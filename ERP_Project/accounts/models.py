from django.db import models
from django.contrib.auth import get_user_model
import uuid


def generate_token():
	return uuid.uuid4().hex


class APIToken(models.Model):
	"""Simple API token for demo purposes.

	Use `X-API-Token: <key>` header to authenticate API requests in this demo.
	"""
	user = models.OneToOneField(get_user_model(), on_delete=models.CASCADE, related_name='api_token')
	key = models.CharField(max_length=40, unique=True, default=generate_token)

	created = models.DateTimeField(auto_now_add=True)

	def __str__(self):
		return f"APIToken(user={self.user.username}, key={self.key[:8]}...)"
