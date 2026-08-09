from django.core.management.base import BaseCommand
from core.models import Notification

class Command(BaseCommand):
    help = "Delete notifications older than 30 days"

    def handle(self, *args, **kwargs):
        Notification.objects.cleanup_old(days=30)
        self.stdout.write(self.style.SUCCESS("Old notifications cleaned up"))
