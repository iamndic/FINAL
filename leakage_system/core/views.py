from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from django.contrib.auth import get_user_model
from .models import Request, Sensor, LeakageReport, ReportRequestLink, Notification
from .serializers import (
    RequestSerializer,
    SensorSerializer,
    LeakageReportSerializer,
    ReportRequestLinkSerializer,
    NotificationSerializer
)
from .permissions import IsCitizen, IsTechnician, IsAdmin


# Citizen Requests
class RequestCreateView(generics.CreateAPIView):
    queryset = Request.objects.all()
    serializer_class = RequestSerializer
    permission_classes = [IsAuthenticated, IsCitizen]

    def perform_create(self, serializer):
        # Save the new citizen request
        request_obj = serializer.save(citizen=self.request.user)

        # Notify all technicians and admins
        User = get_user_model()
        recipients = User.objects.filter(role__in=["Technician", "Admin"])
        for user in recipients:
            Notification.objects.create(
                recipient=user,
                message=f"New request #{request_obj.id} created by {request_obj.citizen.username} at {request_obj.location}"
            )


class RequestListView(generics.ListAPIView):
    serializer_class = RequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'Citizen':
            return Request.objects.filter(citizen=user)
        return Request.objects.all()


class RequestUpdateView(generics.UpdateAPIView):
    queryset = Request.objects.all()
    serializer_class = RequestSerializer
    permission_classes = [IsAuthenticated, IsTechnician | IsAdmin]

    def perform_update(self, serializer):
        # Save the updated request
        request_obj = serializer.save()

        # Notify the citizen about status change
        Notification.objects.create(
            recipient=request_obj.citizen,
            message=f"Your request #{request_obj.id} status changed to {request_obj.status}"
        )


# Sensors
class SensorCreateView(generics.CreateAPIView):
    queryset = Sensor.objects.all()
    serializer_class = SensorSerializer
    permission_classes = [IsAuthenticated, IsAdmin]

class SensorListView(generics.ListAPIView):
    queryset = Sensor.objects.all()
    serializer_class = SensorSerializer
    permission_classes = [IsAuthenticated, IsAdmin | IsTechnician]

class SensorRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Sensor.objects.all()
    serializer_class = SensorSerializer
    permission_classes = [IsAuthenticated, IsAdmin]



# Leakage Reports
class LeakageReportCreateView(generics.CreateAPIView):
    queryset = LeakageReport.objects.all()
    serializer_class = LeakageReportSerializer
    permission_classes = [IsAuthenticated, IsTechnician | IsAdmin]

class LeakageReportListView(generics.ListAPIView):
    queryset = LeakageReport.objects.all()
    serializer_class = LeakageReportSerializer
    permission_classes = [IsAuthenticated, IsTechnician | IsAdmin]


# Linking Reports to Requests
class ReportRequestLinkCreateView(generics.CreateAPIView):
    queryset = ReportRequestLink.objects.all()
    serializer_class = ReportRequestLinkSerializer
    permission_classes = [IsAuthenticated, IsTechnician | IsAdmin]

class ReportRequestLinkListView(generics.ListAPIView):
    queryset = ReportRequestLink.objects.all()
    serializer_class = ReportRequestLinkSerializer
    permission_classes = [IsAuthenticated, IsTechnician | IsAdmin]


# Notifications
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)

class NotificationUpdateView(generics.UpdateAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)

    def perform_update(self, serializer):
        serializer.save(is_read=True)
