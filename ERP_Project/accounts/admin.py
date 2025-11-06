from django.contrib import admin
from django.contrib import admin
from .models import APIToken


@admin.register(APIToken)
class APITokenAdmin(admin.ModelAdmin):
	list_display = ('user', 'key', 'created')
	readonly_fields = ('created',)
