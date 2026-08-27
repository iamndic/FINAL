from rest_framework import serializers
from .models import User, Request, Sensor, LeakageReport, ReportRequestLink, Notification

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'phone']


class UserCreateSerializer(serializers.ModelSerializer):
    """Serializer for admin-created users. Accepts password and role."""
    password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'role', 'phone']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    """Serializer used for updating users; supports optional password change."""
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'role', 'phone']

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'recipient', 'message', 'created_at', 'is_read']

class RequestSerializer(serializers.ModelSerializer):
    citizen = UserSerializer(read_only=True)
    citizen_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), source='citizen', write_only=True, required=False
    )

    class Meta:
        model = Request
        fields = ['id', 'citizen', 'citizen_id', 'description', 'location', 'status', 'created_at']

class SensorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sensor
        fields = ['id', 'sensor_id', 'sensor_type', 'location', 'is_active', 'registered_at']

class LeakageReportSerializer(serializers.ModelSerializer):
    sensor = SensorSerializer(read_only=True)
    sensor_id = serializers.PrimaryKeyRelatedField(
        queryset=Sensor.objects.all(), source='sensor', write_only=True, required=False
    )

    class Meta:
        model = LeakageReport
        fields = ['id', 'sensor', 'sensor_id', 'detected_at', 'status']

class ReportRequestLinkSerializer(serializers.ModelSerializer):
    report_details = LeakageReportSerializer(source='report', read_only=True)
    request_details = RequestSerializer(source='request', read_only=True)

    class Meta:
        model = ReportRequestLink
        fields = ['id', 'report', 'request', 'report_details', 'request_details']

