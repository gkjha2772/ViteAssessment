from rest_framework.response import Response
from rest_framework.decorators import api_view
from rest_framework import status
from django.contrib.auth import authenticate, get_user_model

from .models import APIToken


User = get_user_model()


@api_view(['POST'])
def signup_view(request):
    """Create a new user (signup).

    Expected JSON: {"email": "...", "password": "..."}
    Returns: {"success": True, "token": "..."}
    """
    email = request.data.get('email')
    password = request.data.get('password')
    if not email or not password:
        return Response({'success': False, 'message': 'Email and password required'}, status=status.HTTP_400_BAD_REQUEST)

    # Prevent duplicate users
    if User.objects.filter(username=email).exists() or User.objects.filter(email=email).exists():
        return Response({'success': False, 'message': 'User already exists'}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.create_user(username=email, email=email, password=password)

    # create token
    token_obj = APIToken.objects.create(user=user)
    return Response({'success': True, 'token': token_obj.key})


@api_view(['POST'])
def login_view(request):
    """Authenticate user and return API token.

    Expected JSON: {"email": "...", "password": "..."}
    """
    email = request.data.get('email')
    password = request.data.get('password')
    if not email or not password:
        return Response({'success': False, 'message': 'Email and password required'}, status=status.HTTP_400_BAD_REQUEST)

    # Authenticate using username=email (we set username to email on signup)
    user = authenticate(username=email, password=password)
    if user is None:
        return Response({'success': False, 'message': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

    # Get or create token
    token_obj, _ = APIToken.objects.get_or_create(user=user)
    return Response({'success': True, 'token': token_obj.key})
