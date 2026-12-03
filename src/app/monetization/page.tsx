"use client";

import React, { useEffect, useState } from "react";
import { DollarSign, Link as LinkIcon, Briefcase, Package, Mail, Trash2, Plus } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { formatCurrency } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Select,
  Tabs,
  Textarea
} from "@/components/ui/primitives";
import type {
  AffiliateCampaignRecord,
  MonetizationProjectRecord,
  SponsorshipRecord
} from "@/lib/types";

export default function MonetizationPage() {
  const { setProjectContextHint } = useApp();

  const projects = useWorkspaceCollection<MonetizationProjectRecord>("monetization_projects");
  const affiliates = useWorkspaceCollection<AffiliateCampaignRecord>("affiliate_campaigns");
  const sponsors = useWorkspaceCollection<SponsorshipRecord>("sponsorships");

  const [tab, setTab] = useState("sponsorships");

  const [spForm, setSpForm] = useState({
    brand_name: "",
    contact_email: "",
    outreach_status: "prospect" as SponsorshipRecord["outreach_status"],
    deliverables: "60s mid-roll integration + pinned link",
    deal_value_usd: 1500
  });

  const [affForm, setAffForm] = useState({
    product_name: "",
    affiliate_url: "",
    disclosure_text: "Disclosure: This link may earn a commission at no extra cost to you."
  });

  const [prodForm, setProdForm] = useState({
    category: "digital_product" as MonetizationProjectRecord["category"],
    title: "",
    offer_type: "Prompt Pack / Template",
    price_usd: 29,
    notes: ""
  });

  useEffect(() => {
    setProjectContextHint("Monetization Center");
  }, [setProjectContextHint]);

  const contractedTotal = sponsors.items.reduce((sum, s) => sum + Number(s.deal_value_usd || 0), 0);

  return (
    <AppShell
      title="Monetization Center"
      description="Track AdSense readiness, digital products, affiliate campaigns with disclosures, brand sponsorships, email funnels, and community offers."
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card>
            <p className="text-xs text-[var(--text-secondary)]">Sponsor Pipeline Value</p>
            <p className="mt-1 text-xl font-semibold text-[#73D7C1]">{formatCurrency(contractedTotal)}</p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--text-secondary)]">Active Sponsorships</p>
            <p className="mt-1 text-xl font-semibold">{sponsors.items.length}</p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--text-secondary)]">Affiliate Campaigns</p>
            <p className="mt-1 text-xl font-semibold">{affiliates.items.length}</p>
          </Card>
          <Card>
            <p className="text-xs text-[var(--text-secondary)]">Products, Funnels & Community</p>
            <p className="mt-1 text-xl font-semibold">{projects.items.length}</p>
          </Card>
        </div>

        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "sponsorships", label: "Sponsorships", count: sponsors.items.length },
            { id: "affiliates", label: "Affiliate Marketing", count: affiliates.items.length },
            { id: "products", label: "AdSense, Digital Products, Funnels & Community", count: projects.items.length }
          ]}
        />

        {tab === "sponsorships" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Briefcase className="h-4 w-4 text-[#B8A0FF]" /> Add Brand Deal
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await sponsors.createItem({ ...spForm, payment_status: "unpaid" });
                  setSpForm((p) => ({ ...p, brand_name: "", contact_email: "" }));
                }}
                className="space-y-2.5 text-xs"
              >
                <div>
                  <Label>Brand Name</Label>
                  <Input
                    required
                    value={spForm.brand_name}
                    onChange={(e) => setSpForm({ ...spForm, brand_name: e.target.value })}
                    placeholder="Acme Cloud Backup"
                  />
                </div>
                <div>
                  <Label>Contact Email</Label>
                  <Input
                    type="email"
                    value={spForm.contact_email}
                    onChange={(e) => setSpForm({ ...spForm, contact_email: e.target.value })}
                    placeholder="partnerships@brand.com"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Stage</Label>
                    <Select
                      value={spForm.outreach_status}
                      onChange={(e) =>
                        setSpForm({
                          ...spForm,
                          outreach_status: e.target.value as SponsorshipRecord["outreach_status"]
                        })
                      }
                    >
                      <option value="prospect">Prospect</option>
                      <option value="contacted">Contacted</option>
                      <option value="negotiating">Negotiating</option>
                      <option value="contracted">Contracted</option>
                      <option value="delivered">Delivered</option>
                      <option value="paid">Paid</option>
                    </Select>
                  </div>
                  <div>
                    <Label>Deal Value (USD)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={spForm.deal_value_usd}
                      onChange={(e) => setSpForm({ ...spForm, deal_value_usd: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div>
                  <Label>Deliverables</Label>
                  <Textarea
                    value={spForm.deliverables}
                    onChange={(e) => setSpForm({ ...spForm, deliverables: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full">
                  <Plus className="h-3.5 w-3.5" /> Save Sponsorship
                </Button>
              </form>
            </Card>

            <div className="space-y-3 lg:col-span-8">
              {sponsors.items.map((sp) => (
                <Card key={sp.id} className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="text-sm font-semibold">{sp.brand_name}</p>
                    <p className="text-[var(--text-secondary)]">
                      {sp.deliverables} • {sp.contact_email || "No contact email"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#73D7C1]">
                      {formatCurrency(sp.deal_value_usd)}
                    </span>
                    <Select
                      value={sp.outreach_status}
                      onChange={(e) =>
                        sponsors.updateItem(sp.id, {
                          outreach_status: e.target.value as SponsorshipRecord["outreach_status"]
                        })
                      }
                      className="h-7 w-32 text-xs"
                    >
                      <option value="prospect">Prospect</option>
                      <option value="contacted">Contacted</option>
                      <option value="negotiating">Negotiating</option>
                      <option value="contracted">Contracted</option>
                      <option value="delivered">Delivered</option>
                      <option value="paid">Paid</option>
                    </Select>
                    <button
                      type="button"
                      onClick={() => sponsors.deleteItem(sp.id)}
                      className="text-[var(--text-secondary)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "affiliates" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <LinkIcon className="h-4 w-4 text-[#73D7C1]" /> New Affiliate Campaign
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await affiliates.createItem({ ...affForm, clicks_tracked: 0, conversions_tracked: 0, status: "active" });
                  setAffForm((p) => ({ ...p, product_name: "", affiliate_url: "" }));
                }}
                className="space-y-2.5 text-xs"
              >
                <div>
                  <Label>Product Name</Label>
                  <Input
                    required
                    value={affForm.product_name}
                    onChange={(e) => setAffForm({ ...affForm, product_name: e.target.value })}
                    placeholder="Audio Mastering Suite"
                  />
                </div>
                <div>
                  <Label>Affiliate Tracking URL</Label>
                  <Input
                    required
                    type="url"
                    value={affForm.affiliate_url}
                    onChange={(e) => setAffForm({ ...affForm, affiliate_url: e.target.value })}
                    placeholder="https://partner.example.com/?ref=..."
                  />
                </div>
                <div>
                  <Label>Mandatory Disclosure Text</Label>
                  <Textarea
                    value={affForm.disclosure_text}
                    onChange={(e) => setAffForm({ ...affForm, disclosure_text: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full">
                  Save Affiliate Link
                </Button>
              </form>
            </Card>
            <div className="space-y-3 lg:col-span-8">
              {affiliates.items.map((af) => (
                <Card key={af.id} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{af.product_name}</p>
                    <button
                      type="button"
                      onClick={() => affiliates.deleteItem(af.id)}
                      className="text-[var(--text-secondary)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="truncate font-mono text-[#B8A0FF]">{af.affiliate_url}</p>
                  <p className="text-[var(--text-secondary)]">{af.disclosure_text}</p>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "products" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Package className="h-4 w-4 text-[#B8A0FF]" /> Add Monetization Asset
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await projects.createItem({ ...prodForm, status: "planned" });
                  setProdForm((p) => ({ ...p, title: "", notes: "" }));
                }}
                className="space-y-2.5 text-xs"
              >
                <div>
                  <Label>Stream Category</Label>
                  <Select
                    value={prodForm.category}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        category: e.target.value as MonetizationProjectRecord["category"]
                      })
                    }
                  >
                    <option value="adsense">AdSense & YPP Milestone</option>
                    <option value="digital_product">Digital Product (E-book / Course / Template)</option>
                    <option value="email_funnel">Email Funnel & Welcome Sequence</option>
                    <option value="community">Community & Membership Offer</option>
                  </Select>
                </div>
                <div>
                  <Label>Title</Label>
                  <Input
                    required
                    value={prodForm.title}
                    onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })}
                    placeholder="Engineering Case Study Notion Vault"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Format / Offer Type</Label>
                    <Input
                      value={prodForm.offer_type}
                      onChange={(e) => setProdForm({ ...prodForm, offer_type: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Price (USD)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={prodForm.price_usd}
                      onChange={(e) => setProdForm({ ...prodForm, price_usd: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div>
                  <Label>Sequence / Notes</Label>
                  <Textarea
                    value={prodForm.notes}
                    onChange={(e) => setProdForm({ ...prodForm, notes: e.target.value })}
                    placeholder="Lead magnet -> 3-part welcome sequence -> digital product pitch..."
                  />
                </div>
                <Button type="submit" className="w-full">
                  <DollarSign className="h-3.5 w-3.5" /> Save Monetization Project
                </Button>
              </form>
            </Card>

            <div className="space-y-3 lg:col-span-8">
              {projects.items.map((pr) => (
                <Card key={pr.id} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="accent">{pr.category}</Badge>
                      <span className="text-sm font-semibold">{pr.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#73D7C1]">{formatCurrency(pr.price_usd)}</span>
                      <button
                        type="button"
                        onClick={() => projects.deleteItem(pr.id)}
                        className="text-[var(--text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[var(--text-secondary)]">{pr.offer_type} — {pr.notes}</p>
                </Card>
              ))}
              <Card className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                <Mail className="h-4 w-4 text-[#B8A0FF]" />
                Email funnel automation connects to Resend when <code className="text-[#B8A0FF]">RESEND_API_KEY</code> is configured.
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
