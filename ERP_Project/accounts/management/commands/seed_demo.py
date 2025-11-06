from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

from accounts.models import APIToken


class Command(BaseCommand):
    help = 'Seed demo users and API tokens (idempotent)'

    def add_arguments(self, parser):
        parser.add_argument('--analyst', action='store_true', help='Also create analyst@vite.co.in')

    def handle(self, *args, **options):
        User = get_user_model()

        demo_users = [
            ('viewer@vite.co.in', 'pass123'),
        ]
        if options.get('analyst'):
            demo_users.append(('analyst@vite.co.in', 'pass123'))

        for email, password in demo_users:
            user, created = User.objects.get_or_create(username=email, defaults={'email': email})
            if created:
                user.set_password(password)
                user.save()
                self.stdout.write(self.style.SUCCESS(f'Created user {email}'))
            else:
                # ensure password is set to demo value (idempotent but explicit)
                try:
                    user.set_password(password)
                    user.save()
                    self.stdout.write(self.style.NOTICE(f'Updated password for existing user {email}'))
                except Exception:
                    pass

            token_obj, tok_created = APIToken.objects.get_or_create(user=user)
            if tok_created:
                self.stdout.write(self.style.SUCCESS(f'Created token for {email}: {token_obj.key}'))
            else:
                self.stdout.write(self.style.WARNING(f'Existing token for {email}: {token_obj.key}'))

        self.stdout.write(self.style.SUCCESS('Demo seeding complete.'))
