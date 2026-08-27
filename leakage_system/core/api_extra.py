from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.db.models import Q

from .models import Request, Notification
from .serializers import (
    UserSerializer, NotificationSerializer, UserCreateSerializer, UserUpdateSerializer
)
from .permissions import IsAdmin, IsTechnician


class UserListCreateView(generics.ListCreateAPIView):
    """List users and allow admin to create users via API.

    Supports filtering by ?role=Citizen|Technician|Admin
    """
    queryset = get_user_model().objects.all()

    def get_permissions(self):
        # User management is admin-only.
        return [IsAuthenticated(), IsAdmin()]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return UserCreateSerializer
        return UserSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        role = self.request.query_params.get('role')
        if role:
            qs = qs.filter(role__iexact=role)
        return qs


class UserRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update or delete a user.

    - GET: any authenticated user (or Admin) can retrieve user info
    - PATCH/PUT/DELETE: Admin-only (or user updating their own profile)
    """
    queryset = get_user_model().objects.all()

    def get_permissions(self):
        if self.request.method in ('PUT', 'PATCH', 'DELETE'):
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return UserUpdateSerializer
        return UserSerializer

    def get_object(self):
        obj = super().get_object()
        if self.request.user.role != 'Admin' and obj.pk != self.request.user.pk:
            raise PermissionDenied("You do not have permission to view this user.")
        return obj


class NotificationCreateView(generics.CreateAPIView):
    """Create notifications targeted to citizens associated with given request ids.

    Accepts payload:
    {
      "request_ids": [1,2,3],
      "status": "Resolved",   # optional: if provided, will update the request status
      "message": "Custom message"
    }
    """
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        # only technicians or admins may create these notifications
        if not getattr(request.user, 'role', None) in ('Technician', 'Admin'):
            return Response({'detail': 'Permission denied.'}, status=403)
        data = request.data
        request_ids = data.get('request_ids') or []
        status_value = data.get('status')
        message = data.get('message') or None
        valid_statuses = {choice[0] for choice in Request.STATUS_CHOICES}

        if not request_ids:
            return Response({'detail': 'At least one request_id is required.'}, status=400)
        if status_value and status_value not in valid_statuses:
            return Response({'detail': f'Invalid status value. Use one of: {", ".join(valid_statuses)}'}, status=400)

        created = []
        for rid in request_ids:
            try:
                req = Request.objects.get(pk=rid)
            except Request.DoesNotExist:
                continue
            # Optionally update request status
            if status_value:
                req.status = status_value
                req.save()

            # Determine recipient (the citizen who created the request)
            recipient = req.citizen
            text = message or f"Update: your request #{req.id} status is {req.status}"
            notif = Notification.objects.create(recipient=recipient, message=text)
            created.append(notif)

        serializer = self.get_serializer(created, many=True)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class UserMeView(generics.RetrieveUpdateAPIView):
    """Return and allow editing of the currently authenticated user's profile and password."""
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return UserUpdateSerializer
        return UserSerializer

    def get_object(self):
        return self.request.user


class ForgotPasswordView(generics.GenericAPIView):
    """Request password reset link via Email, Phone, or Username."""
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        identifier = (request.data.get('identifier') or '').strip()
        delivery_method = request.data.get('delivery_method', 'email').lower()

        if not identifier:
            return Response({'detail': 'Please provide your registered Email, Phone Number, or Username.'}, status=status.HTTP_400_BAD_REQUEST)

        User = get_user_model()
        user = User.objects.filter(
            Q(email__iexact=identifier) | Q(username__iexact=identifier) | Q(phone__iexact=identifier)
        ).first()

        if not user:
            return Response({'detail': 'No account found with the provided information.'}, status=status.HTTP_404_NOT_FOUND)

        uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        reset_url = f"/reset-password?uid={uidb64}&token={token}"

        # In a production environment, send email/SMS; create in-app notification and return demo link
        Notification.objects.create(
            recipient=user,
            message=f"Password reset requested. Use link to reset: {reset_url}"
        )

        recipient_hint = user.email if delivery_method == 'email' else (user.phone or user.email)
        return Response({
            'detail': f'Password reset link dispatched via {delivery_method.upper()} to {recipient_hint}.',
            'recipient': recipient_hint,
            'reset_url': reset_url,
            'uid': uidb64,
            'token': token,
        }, status=status.HTTP_200_OK)


class ResetPasswordView(generics.GenericAPIView):
    """Reset password using secure uid and token."""
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        uidb64 = request.data.get('uid')
        token = request.data.get('token')
        new_password = (request.data.get('new_password') or '').strip()

        if not uidb64 or not token or not new_password:
            return Response({'detail': 'Token, UID, and new password are required.'}, status=status.HTTP_400_BAD_REQUEST)

        if len(new_password) < 6:
            return Response({'detail': 'Password must be at least 6 characters long.'}, status=status.HTTP_400_BAD_REQUEST)

        User = get_user_model()
        try:
            uid_str = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid_str)
        except Exception:
            return Response({'detail': 'Invalid or expired password reset link.'}, status=status.HTTP_400_BAD_REQUEST)

        if not default_token_generator.check_token(user, token):
            return Response({'detail': 'Reset link is invalid or has already been used. Please request a new one.'}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save()

        Notification.objects.create(
            recipient=user,
            message='Your password was successfully updated.'
        )

        return Response({'detail': 'Password successfully reset! You can now log in.'}, status=status.HTTP_200_OK)
