from django.urls import path
from .views import dashboard_data, dashboard_page, add_transaction

urlpatterns = [
    path('', dashboard_page, name='dashboard_page'),
    path('data/', dashboard_data, name='dashboard_data'),
    path('add/', add_transaction, name='dashboard_add'),
]
