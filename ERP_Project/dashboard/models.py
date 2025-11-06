from django.db import models


class Transaction(models.Model):
	date = models.DateField()
	product = models.CharField(max_length=200)
	category = models.CharField(max_length=100)
	amount = models.DecimalField(max_digits=12, decimal_places=2)

	created = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['-date']

	def __str__(self):
		return f"{self.date} - {self.product} ({self.category}) : {self.amount}"
