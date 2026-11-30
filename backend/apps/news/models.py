from django.conf import settings
from django.db import models


class NewsFeed(models.Model):
    """An RSS or Atom feed that pip reads. Super admins add and switch them off in Django admin."""

    url = models.URLField(max_length=500, unique=True)  # https only (checked in the admin form and again when fetching)
    name = models.CharField(max_length=80)  # the source name members see: "News · <name>"
    active = models.BooleanField(default=True)
    added_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    last_fetched_at = models.DateTimeField(null=True, blank=True)
    last_error = models.CharField(max_length=200, blank=True)  # empty after a good fetch
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.name


class NewsItem(models.Model):
    """One headline pip has posted. The unique link is what stops the same story being posted twice."""

    feed = models.ForeignKey(NewsFeed, on_delete=models.CASCADE, related_name="items")
    link = models.URLField(max_length=500, unique=True)
    title = models.CharField(max_length=300)
    published_at = models.DateTimeField(null=True, blank=True)
    post = models.OneToOneField("social.Post", on_delete=models.CASCADE, related_name="news_item")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["feed"]), models.Index(fields=["-created_at"])]

    def __str__(self) -> str:
        return self.title
