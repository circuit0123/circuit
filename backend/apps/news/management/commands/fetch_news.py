from apps.news.services import run_news
from core.jobs import JobCommand


class Command(JobCommand):
    help = "Post new headlines from the news feeds to Pulse as pip (hourly; flag: pulse)."
    flag = "pulse"

    def run(self) -> dict:
        return run_news()
