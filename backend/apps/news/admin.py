from django import forms
from django.contrib import admin

from apps.news.models import NewsFeed, NewsItem
from core.adminbase import AuditedAdmin, ReadOnlyAdmin


class NewsFeedForm(forms.ModelForm):
    class Meta:
        model = NewsFeed
        fields = ["name", "url", "active"]

    def clean_url(self) -> str:
        url = self.cleaned_data["url"]
        if not url.startswith("https://"):
            raise forms.ValidationError("Feed addresses must start with https://")
        return url


@admin.register(NewsFeed)
class NewsFeedAdmin(AuditedAdmin):
    """The feeds pip reads. Untick Active to stop one; every change is audit-logged."""

    form = NewsFeedForm
    list_display = ("name", "url", "active", "last_fetched_at", "last_error")
    list_filter = ("active",)
    readonly_fields = ("last_fetched_at", "last_error", "added_by", "created_at")

    def save_model(self, request, obj, form, change):
        if not change:
            obj.added_by = request.user
        super().save_model(request, obj, form, change)


@admin.register(NewsItem)
class NewsItemAdmin(ReadOnlyAdmin):
    """Headlines pip has posted. To remove one, hide its post in the moderation admin."""

    list_display = ("title", "feed", "published_at", "created_at")
    list_filter = ("feed",)
