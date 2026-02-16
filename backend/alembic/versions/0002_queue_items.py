"""add queue items

Revision ID: 0002_queue_items
Revises: 0001_initial
Create Date: 2026-02-14 00:20:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "0002_queue_items"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "queue_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("user_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("song_id", sa.Integer(), sa.ForeignKey("songs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("session_id", sa.String(length=128), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
    )
    op.create_index("ix_queue_items_user_id", "queue_items", ["user_id"])
    op.create_index("ix_queue_items_song_id", "queue_items", ["song_id"])
    op.create_index("ix_queue_items_session_id", "queue_items", ["session_id"])
    op.create_index("ix_queue_items_created_at", "queue_items", ["created_at"])


def downgrade() -> None:
    op.drop_index("ix_queue_items_created_at", table_name="queue_items")
    op.drop_index("ix_queue_items_session_id", table_name="queue_items")
    op.drop_index("ix_queue_items_song_id", table_name="queue_items")
    op.drop_index("ix_queue_items_user_id", table_name="queue_items")
    op.drop_table("queue_items")
