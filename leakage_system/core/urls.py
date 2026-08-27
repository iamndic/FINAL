from django.urls import path
from .views import NotificationListView, NotificationUpdateView
from .views import (
    RequestCreateView, RequestListView, RequestUpdateView,
    SensorCreateView, SensorListView, SensorRetrieveUpdateDestroyView,
    LeakageReportCreateView, LeakageReportListView,
    ReportRequestLinkCreateView, ReportRequestLinkListView
)
# Additional API views implemented in api_extra.py
from .api_extra import (
    UserListCreateView, UserRetrieveUpdateDestroyView, NotificationCreateView, UserMeView,
    ForgotPasswordView, ResetPasswordView
)


urlpatterns = [
    # Requests
    path('requests/', RequestListView.as_view(), name='request_list'),
    path('requests/create/', RequestCreateView.as_view(), name='request_create'),
    path('requests/<int:pk>/update/', RequestUpdateView.as_view(), name='request_update'),

    # Sensors
    path('sensors/', SensorListView.as_view(), name='sensor_list'),
    path('sensors/create/', SensorCreateView.as_view(), name='sensor_create'),
    path('sensors/<int:pk>/', SensorRetrieveUpdateDestroyView.as_view(), name='sensor_detail'),
    path('sensors/<int:pk>/update/', SensorRetrieveUpdateDestroyView.as_view(), name='sensor_update'),


    # Leakage Reports
    path('reports/', LeakageReportListView.as_view(), name='report_list'),
    path('reports/create/', LeakageReportCreateView.as_view(), name='report_create'),

    # Report-Request Links
    path('links/', ReportRequestLinkListView.as_view(), name='link_list'),
    path('links/create/', ReportRequestLinkCreateView.as_view(), name='link_create'),
   
   # Notifications
   
    path('notifications/', NotificationListView.as_view(), name='notification_list'),
    path('notifications/create/', NotificationCreateView.as_view(), name='notification_create'),
    path('notifications/<int:pk>/update/', NotificationUpdateView.as_view(), name='notification_update'),

    # User management (admin)
    path('users/', UserListCreateView.as_view(), name='user_list_create'),
    path('users/me/', UserMeView.as_view(), name='user_me'),
    path('users/<int:pk>/', UserRetrieveUpdateDestroyView.as_view(), name='user_detail'),

    # Password Recovery & Reset
    path('auth/forgot-password/', ForgotPasswordView.as_view(), name='auth_forgot_password'),
    path('auth/reset-password/', ResetPasswordView.as_view(), name='auth_reset_password'),
]

