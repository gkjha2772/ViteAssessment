from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.db.models import Sum
from django.utils import timezone
from datetime import datetime, timedelta

from .models import Transaction
from accounts.models import APIToken
import json
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt


@login_required
def dashboard_page(request):
    """Render the dashboard page. Requires user to be authenticated (session)."""
    return render(request, 'dashboard/dashboard.html')


def _authenticate_request(request):
    """Authenticate by session or X-API-Token header (simple demo token).

    Returns user or None.
    """
    # Check header first
    token_key = request.META.get('HTTP_X_API_TOKEN')
    if token_key:
        try:
            token = APIToken.objects.select_related('user').get(key=token_key)
            return token.user
        except APIToken.DoesNotExist:
            return None

    # Fall back to session-authenticated user
    if request.user and request.user.is_authenticated:
        return request.user

    return None


def dashboard_data(request):
    """API endpoint returning summary, chart and table data.

    Accepts session authentication or header 'X-API-Token'.
    """
    user = _authenticate_request(request)
    if not user:
        return JsonResponse({'detail': 'Authentication credentials were not provided.'}, status=401)

    # Aggregated summary
    totals = Transaction.objects.aggregate(total_sales=Sum('amount'), total_orders=Sum('amount'))
    total_sales = totals.get('total_sales') or 0
    # total_orders as count
    total_orders = Transaction.objects.count()
    inventory_count = max(0, 100 - Transaction.objects.count())  # demo value

    # Chart: sales by month (last 6 months) — aggregate by month
    today = timezone.now().date()
    labels = []
    values = []
    for i in range(5, -1, -1):
        month_start = (today.replace(day=1) - timedelta(days=i*30)).replace(day=1)
        month_end = (month_start + timedelta(days=31)).replace(day=1) - timedelta(days=1)
        month_str = month_start.strftime('%b')
        labels.append(month_str)
        month_sum = Transaction.objects.filter(date__year=month_start.year, date__month=month_start.month).aggregate(s=Sum('amount'))['s'] or 0
        values.append(float(month_sum))

    # Table: last 10 transactions
    rows_qs = Transaction.objects.all()[:10]
    table = [
        {
            'date': t.date.isoformat(),
            'product': t.product,
            'category': t.category,
            'amount': float(t.amount),
        }
        for t in rows_qs
    ]

    # If no transactions exist, return seeded sample rows
    if not table:
        table = [
            {"date": "2025-01-10", "product": "Laptop", "category": "Electronics", "amount": 45000},
            {"date": "2025-01-11", "product": "Mouse", "category": "Accessories", "amount": 1500},
            {"date": "2025-01-12", "product": "Keyboard", "category": "Accessories", "amount": 2500},
            {"date": "2025-02-01", "product": "Monitor", "category": "Electronics", "amount": 7500},
            {"date": "2025-03-05", "product": "Chair", "category": "Furniture", "amount": 1200},
        ]

    payload = {
        'summary': {
            'total_sales': float(total_sales),
            'total_orders': total_orders,
            'inventory_count': inventory_count,
        },
        'chart': {
            'labels': labels,
            'values': values,
        },
        'table': table,
    }

    return JsonResponse(payload)


@csrf_exempt
@require_http_methods(['POST'])
def add_transaction(request):
    """API to add a Transaction row.

    Accepts JSON: { "date": "YYYY-MM-DD", "product": "...", "category": "...", "amount": number }
    Auth: X-API-Token header or session cookie.
    """
    user = _authenticate_request(request)
    if not user:
        return JsonResponse({'detail': 'Authentication credentials were not provided.'}, status=401)

    try:
        payload = json.loads(request.body.decode('utf-8'))
    except Exception:
        return JsonResponse({'detail': 'Invalid JSON'}, status=400)

    date = payload.get('date')
    product = payload.get('product')
    category = payload.get('category')
    amount = payload.get('amount')

    if not all([date, product, category, amount]):
        return JsonResponse({'detail': 'date, product, category and amount are required'}, status=400)

    try:
        # Basic cast
        amt = float(amount)
    except Exception:
        return JsonResponse({'detail': 'Invalid amount'}, status=400)

    try:
        obj = Transaction.objects.create(date=date, product=product, category=category, amount=amt)
    except Exception as e:
        return JsonResponse({'detail': f'Error creating transaction: {e}'}, status=500)

    return JsonResponse({'success': True, 'id': obj.id, 'date': obj.date.isoformat(), 'product': obj.product, 'category': obj.category, 'amount': float(obj.amount)})
