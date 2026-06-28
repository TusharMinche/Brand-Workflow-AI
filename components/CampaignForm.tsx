"use client";

import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  PLATFORMS,
  TONES,
  type CampaignInput,
  type Platform,
  type Tone,
} from "@/lib/types";

const EXAMPLE: CampaignInput = {
  brandName: "Lumen",
  campaignGoal: "Drive free-trial signups for our team workspace",
  targetAudience: "Startup founders and small product teams (5–50 people)",
  platform: "Multi-channel",
  tone: "Bold",
};

export function CampaignForm({
  onGenerate,
  isRunning,
}: {
  onGenerate: (input: CampaignInput) => void;
  isRunning: boolean;
}) {
  const [brandName, setBrandName] = useState("");
  const [campaignGoal, setCampaignGoal] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [platform, setPlatform] = useState<Platform>("Multi-channel");
  const [tone, setTone] = useState<Tone>("Bold");

  const canSubmit =
    brandName.trim() && campaignGoal.trim() && targetAudience.trim();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || isRunning) return;
    onGenerate({
      brandName: brandName.trim(),
      campaignGoal: campaignGoal.trim(),
      targetAudience: targetAudience.trim(),
      platform,
      tone,
    });
  }

  function fillExample() {
    setBrandName(EXAMPLE.brandName);
    setCampaignGoal(EXAMPLE.campaignGoal);
    setTargetAudience(EXAMPLE.targetAudience);
    setPlatform(EXAMPLE.platform);
    setTone(EXAMPLE.tone);
  }

  return (
    <Card className="border-border/60 bg-card/60 backdrop-blur">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="text-lg">Campaign Brief</CardTitle>
            <CardDescription>
              Give the squad a brief. They&apos;ll handle the rest.
            </CardDescription>
          </div>
          <button
            type="button"
            onClick={fillExample}
            disabled={isRunning}
            className="shrink-0 text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline disabled:opacity-40"
          >
            Try an example
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="brandName">Brand name</Label>
            <Input
              id="brandName"
              placeholder="e.g. Lumen"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              disabled={isRunning}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="campaignGoal">Campaign goal</Label>
            <Textarea
              id="campaignGoal"
              placeholder="What should this campaign achieve?"
              value={campaignGoal}
              onChange={(e) => setCampaignGoal(e.target.value)}
              disabled={isRunning}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetAudience">Target audience</Label>
            <Textarea
              id="targetAudience"
              placeholder="Who are we talking to?"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              disabled={isRunning}
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Platform</Label>
              <Select
                value={platform}
                onValueChange={(v) => setPlatform(v as Platform)}
                disabled={isRunning}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tone</Label>
              <Select
                value={tone}
                onValueChange={(v) => setTone(v as Tone)}
                disabled={isRunning}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TONES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            type="submit"
            disabled={!canSubmit || isRunning}
            className="w-full"
            size="lg"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Squad at work…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Campaign
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
