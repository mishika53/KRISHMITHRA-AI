"""Initial KrishiMitra AI MySQL schema.

Revision ID: 20261217_0001
Revises:
Create Date: 2026-12-17
"""

from alembic import op
import sqlalchemy as sa

revision = "20261217_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("phone", sa.String(length=20), nullable=True),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("district", sa.String(length=100), nullable=True),
        sa.Column("village", sa.String(length=120), nullable=True),
        sa.Column("preferred_language", sa.String(length=10), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
        sa.UniqueConstraint("phone"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_phone", "users", ["phone"], unique=True)

    op.create_table(
        "crops",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("slug", sa.String(length=50), nullable=False),
        sa.Column("name_en", sa.String(length=100), nullable=False),
        sa.Column("name_pa", sa.String(length=100), nullable=False),
        sa.Column("name_hi", sa.String(length=100), nullable=False),
        sa.Column("scientific_name", sa.String(length=120), nullable=False),
        sa.Column("season", sa.String(length=100), nullable=False),
        sa.Column("description_en", sa.Text(), nullable=False),
        sa.Column("description_pa", sa.Text(), nullable=False),
        sa.Column("description_hi", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("slug"),
    )
    op.create_index("ix_crops_slug", "crops", ["slug"], unique=True)

    op.create_table(
        "diseases",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("crop_id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("model_label", sa.String(length=120), nullable=False),
        sa.Column("is_healthy", sa.Boolean(), nullable=False),
        sa.Column("severity_level", sa.String(length=30), nullable=False),
        sa.Column("pathogen_name", sa.String(length=180), nullable=False),
        sa.Column("name_en", sa.String(length=180), nullable=False),
        sa.Column("name_pa", sa.String(length=180), nullable=False),
        sa.Column("name_hi", sa.String(length=180), nullable=False),
        sa.Column("symptoms_en", sa.Text(), nullable=False),
        sa.Column("symptoms_pa", sa.Text(), nullable=False),
        sa.Column("symptoms_hi", sa.Text(), nullable=False),
        sa.Column("causes_en", sa.Text(), nullable=False),
        sa.Column("causes_pa", sa.Text(), nullable=False),
        sa.Column("causes_hi", sa.Text(), nullable=False),
        sa.Column("environmental_conditions_en", sa.Text(), nullable=False),
        sa.Column("environmental_conditions_pa", sa.Text(), nullable=False),
        sa.Column("environmental_conditions_hi", sa.Text(), nullable=False),
        sa.Column("reference_sources", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["crop_id"], ["crops.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("model_label"),
        sa.UniqueConstraint("slug"),
    )
    op.create_index("ix_diseases_crop_id", "diseases", ["crop_id"], unique=False)
    op.create_index("ix_diseases_model_label", "diseases", ["model_label"], unique=True)
    op.create_index("ix_diseases_slug", "diseases", ["slug"], unique=True)

    op.create_table(
        "disease_treatments",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("disease_id", sa.Integer(), nullable=False),
        sa.Column("category", sa.String(length=40), nullable=False),
        sa.Column("step_order", sa.Integer(), nullable=False),
        sa.Column("content_en", sa.Text(), nullable=False),
        sa.Column("content_pa", sa.Text(), nullable=False),
        sa.Column("content_hi", sa.Text(), nullable=False),
        sa.Column("requires_expert_consultation", sa.Boolean(), nullable=False),
        sa.Column("source_reference", sa.String(length=255), nullable=False),
        sa.ForeignKeyConstraint(["disease_id"], ["diseases.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_disease_treatments_category", "disease_treatments", ["category"], unique=False)
    op.create_index("ix_disease_treatments_disease_id", "disease_treatments", ["disease_id"], unique=False)

    op.create_table(
        "diagnoses",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("crop_id", sa.Integer(), nullable=True),
        sa.Column("disease_id", sa.Integer(), nullable=True),
        sa.Column("image_url", sa.String(length=500), nullable=False),
        sa.Column("predicted_label", sa.String(length=120), nullable=True),
        sa.Column("confidence_score", sa.Float(), nullable=False),
        sa.Column("is_confident", sa.Boolean(), nullable=False),
        sa.Column("is_healthy", sa.Boolean(), nullable=False),
        sa.Column("inference_mode", sa.String(length=30), nullable=False),
        sa.Column("language", sa.String(length=10), nullable=False),
        sa.Column("top_predictions_json", sa.Text(), nullable=False),
        sa.Column("summary_text", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["crop_id"], ["crops.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["disease_id"], ["diseases.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_diagnoses_created_at", "diagnoses", ["created_at"], unique=False)
    op.create_index("ix_diagnoses_crop_id", "diagnoses", ["crop_id"], unique=False)
    op.create_index("ix_diagnoses_disease_id", "diagnoses", ["disease_id"], unique=False)
    op.create_index("ix_diagnoses_user_id", "diagnoses", ["user_id"], unique=False)

    op.create_table(
        "chat_sessions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("diagnosis_id", sa.Integer(), nullable=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("language", sa.String(length=10), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["diagnosis_id"], ["diagnoses.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_chat_sessions_user_id", "chat_sessions", ["user_id"], unique=False)

    op.create_table(
        "chat_messages",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("session_id", sa.Integer(), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("referenced_disease_slugs", sa.Text(), nullable=True),
        sa.Column("provider", sa.String(length=50), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["session_id"], ["chat_sessions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_chat_messages_created_at", "chat_messages", ["created_at"], unique=False)
    op.create_index("ix_chat_messages_session_id", "chat_messages", ["session_id"], unique=False)


def downgrade() -> None:
    op.drop_table("chat_messages")
    op.drop_table("chat_sessions")
    op.drop_table("diagnoses")
    op.drop_table("disease_treatments")
    op.drop_table("diseases")
    op.drop_table("crops")
    op.drop_table("users")
