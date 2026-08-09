from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404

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
        # Listing requires authentication; creation requires admin
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]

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
    - PATCH/PUT/DELETE: Admin-only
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


class UserMeView(generics.RetrieveAPIView):
    """Return current authenticated user's information"""
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)
