from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0012_member_headline'),
    ]

    operations = [
        migrations.AddField(
            model_name='member',
            name='is_bot',
            field=models.BooleanField(db_default=False, default=False),
        ),
        migrations.AddIndex(
            model_name='member',
            index=models.Index(fields=['is_bot'], name='accounts_me_is_bot_idx'),
        ),
    ]
