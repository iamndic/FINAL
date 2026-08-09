
from django.contrib import admin
from .models import User, Request, Sensor, LeakageReport, ReportRequestLink, Notification

admin.site.register(User)
admin.site.register(Request)
admin.site.register(Sensor)
admin.site.register(LeakageReport)
admin.site.register(ReportRequestLink)
admin.site.register(Notification)
