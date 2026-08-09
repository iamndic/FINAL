from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
from datetime import timedelta
from django.conf import settings

class User(AbstractUser):
    ROLE_CHOICES = [
        ('Citizen', 'Citizen'),
        ('Admin', 'Admin'),
        ('Technician', 'Technician'),
    ]
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='Citizen')
    phone = models.CharField(max_length=20, blank=True, null=True)

class Request(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Progress', 'In Progress'),
        ('Resolved', 'Resolved'),
    ]
    citizen = models.ForeignKey(User, on_delete=models.CASCADE, related_name='requests')
    description = models.TextField()
    location = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    created_at = models.DateTimeField(auto_now_add=True)

# NEW: Sensor model
class Sensor(models.Model):
    SENSOR_TYPES = [
        ('Leakage', 'Leakage'),
        ('Pressure', 'Pressure'),
        ('Flow', 'Flow'),
    ]
    sensor_id = models.CharField(max_length=50, unique=True)
    sensor_type = models.CharField(max_length=20, choices=SENSOR_TYPES, default='Leakage')
    location = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    registered_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.sensor_id} ({self.sensor_type})"

# UPDATED: LeakageReport now links to Sensor
class LeakageReport(models.Model):
    STATUS_CHOICES = [
        ('Unverified', 'Unverified'),
        ('Verified', 'Verified'),
    ]
    sensor = models.ForeignKey(Sensor, on_delete=models.CASCADE, related_name='reports',null=True, blank=True)
    detected_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Unverified')

    def __str__(self):
        return f"Report from {self.sensor.sensor_id} at {self.detected_at}"

class ReportRequestLink(models.Model):
    report = models.ForeignKey(LeakageReport, on_delete=models.CASCADE)
    request = models.ForeignKey(Request, on_delete=models.CASCADE)

class NotificationManager(models.Manager):
    def cleanup_old(self):
        days = getattr(settings, "NOTIFICATION_RETENTION_DAYS", 30)
        cutoff = timezone.now() - timedelta(days=days)
        self.filter(created_at__lt=cutoff).delete()

class Notification(models.Model):
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notifications")
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    objects = NotificationManager()

    def __str__(self):
        return f"Notification for {self.recipient.username} - {self.message[:30]}"
