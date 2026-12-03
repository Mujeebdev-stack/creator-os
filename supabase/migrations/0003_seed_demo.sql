-- ============================================================================
-- CREATOR OS — Seed Data (Configurable Plans, Feature Flags & Demo Workspace)
-- Note: Demo records are explicitly flagged with is_demo = TRUE
-- ============================================================================

INSERT INTO public.subscription_plans (plan_code, display_name, monthly_price_usd, monthly_price_pkr, max_channels, monthly_ai_credits, features)
VALUES
  ('free', 'Free', 0.00, 0.00, 1, 100, '["1 channel workspace", "100 monthly AI credits", "Basic script editor", "Starter prompt library", "Manual project pipeline"]'::jsonb),
  ('creator', 'Creator', 29.00, 8100.00, 3, 1000, '["Up to 3 channels", "1,000 monthly AI credits", "Full Script Writer & version history", "Thumbnail Studio", "Content calendar & SEO tools"]'::jsonb),
  ('pro', 'Pro', 79.00, 22000.00, 10, 5000, '["Up to 10 channels", "5,000 monthly AI credits", "Multi-model AI Gateway & fallbacks", "Voiceover & Production Studio", "Automation workflows & agent chains"]'::jsonb),
  ('agency', 'Agency', 199.00, 55500.00, 50, 25000, '["Up to 50 channels", "25,000 monthly AI credits", "Team roles & client workspaces", "Freelancer & SOP management", "Priority reporting & custom limits"]'::jsonb)
ON CONFLICT (plan_code) DO NOTHING;

INSERT INTO public.feature_flags (key, enabled, description)
VALUES
  ('multi_model_fallback', TRUE, 'Automatic provider fallback when primary AI model fails'),
  ('spending_protection', TRUE, 'Confirm expensive AI operations and enforce monthly workspace limits'),
  ('youtube_oauth_upload', TRUE, 'Allow authorized YouTube Data API v3 upload workflows'),
  ('pakistan_billing_adapter', TRUE, 'Enable configurable Pakistan-friendly billing options alongside Stripe')
ON CONFLICT (key) DO NOTHING;
