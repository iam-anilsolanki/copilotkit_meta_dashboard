"use client";

import { useCopilotAction } from "@copilotkit/react-core";
import { CopilotChat } from "@copilotkit/react-ui";
import "@copilotkit/react-ui/styles.css";
import { useEffect, useState } from "react";

// Predefined query for Phase 1
const PREDEFINED_QUERY = "Get the data about ad performance for last 30days";

interface MetaApiResponse {
  data?: Array<Record<string, string | number>>;
  error?: {
    message: string;
    type: string;
    code: number;
  };
}

export default function Page() {
  const [apiData, setApiData] = useState<MetaApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Phase 1: Boot-time API Call
  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      setError(null);
      try {
        const accountId = process.env.NEXT_PUBLIC_META_AD_ACCOUNT_ID;
        const accessToken = process.env.NEXT_PUBLIC_META_ACCESS_TOKEN;

        if (!accountId || !accessToken) {
          throw new Error("Missing Meta Ad Account ID or Access Token in environment variables.");
        }

        // Metrics and params based on the "predefined" query requirement
        const metrics = [
          "impressions", "spend", "reach", "clicks", "conversions", "cpc", "cpm", "ctr",'date_start','date_stop','ad_id','ad_name','campaign_name'
        ];

        const baseUrl = `https://graph.facebook.com/v24.0/act_${accountId}/insights`;
        const params = new URLSearchParams({
          level: "ad",
          fields: metrics.join(","),
          date_preset: "last_30d",
          access_token: accessToken,
        });

        const apiEndpoint = `${baseUrl}?${params.toString()}`;
        console.log(`Phase 1: Fetching initial data for query: "${PREDEFINED_QUERY}"`);

        const res = await fetch(apiEndpoint);
        const data: MetaApiResponse = await res.json();

        if (data.error) {
          throw new Error(data.error.message);
        }

        console.log("Phase 1: API Response received successfully.");
        setApiData(data);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("Phase 1 Error:", message);
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, []);

  // Define the structured tool with full Meta Ads schema for Phase 2 follow-ups
  useCopilotAction({
    name: "generateMetaAdsIntent",
    description: "Generates a structured intent and Meta API request from a natural language query for follow-up questions.",
    parameters: [
      {
        name: "metrics",
        type: "string[]",
        description: "List of Meta Ads metrics (fields)",
        enum: [
          "ad_id", "ad_name", "adset_id", "adset_name", "campaign_id", "campaign_name", "account_id", "account_name", "account_currency", "created_time", "updated_time", "objective", "optimization_goal", "buying_type", "country", "dma", "publisher_platform", "platform_position", "device_platform", "impressions", "spend", "reach", "frequency", "clicks", "unique_clicks", "cpc", "cpm", "cpp", "ctr", "inline_link_clicks", "inline_link_click_ctr", "outbound_clicks", "outbound_clicks_ctr", "cost_per_ad_click", "cost_per_inline_link_click", "cost_per_inline_post_engagement", "cost_per_unique_click", "cost_per_unique_inline_link_click", "cost_per_unique_outbound_click", "cost_per_one_thousand_ad_impression", "social_spend", "actions", "action_values", "conversions", "conversion_values", "cost_per_action_type", "cost_per_conversion", "cost_per_unique_action_type", "cost_per_unique_conversion", "result_rate", "results", "cost_per_result", "objective_results", "objective_result_rate", "cost_per_objective_result", "purchase_roas", "mobile_app_purchase_roas", "website_purchase_roas", "website_ctr", "video_play_actions", "video_p25_watched_actions", "video_p50_watched_actions", "video_p75_watched_actions", "video_p95_watched_actions", "video_p100_watched_actions", "video_30_sec_watched_actions", "video_avg_time_watched_actions", "video_time_watched_actions", "cost_per_15_sec_video_view", "cost_per_2_sec_continuous_video_view", "cost_per_thruplay", "age", "gender", "hourly_stats_aggregated_by_advertiser_time_zone", "hourly_stats_aggregated_by_audience_time_zone", "product_id", "product_category_breakdown", "product_brand_breakdown", "product_group_retailer_id", "product_set_id_breakdown", "ad_format_asset", "body_asset", "title_asset", "image_asset", "video_asset", "media_asset", "canvas_avg_view_percent", "canvas_avg_view_time", "catalog_segment_actions", "catalog_segment_value", "catalog_segment_value_mobile_purchase_roas", "catalog_segment_value_omni_purchase_roas", "catalog_segment_value_website_purchase_roas", "converted_product_quantity", "converted_product_value", "instant_experience_clicks_to_open", "instant_experience_clicks_to_start", "instant_experience_outbound_clicks", "interactive_component_tap", "location", "marketing_messages_delivered", "marketing_messages_delivery_rate", "marketing_messages_read_rate_benchmark", "shops_assisted_purchases"
        ],
        required: true,
      },
      {
        name: "dimensions",
        type: "string[]",
        description: "Breakdown dimensions",
        enum: [
          "action_device", "action_canvas_component_name", "action_carousel_card_id", "action_carousel_card_name", "action_destination", "action_reaction", "action_target_id", "action_type", "action_video_sound", "action_video_type", "ad_format_asset", "age", "app_id", "body_asset", "call_to_action_asset", "country", "description_asset", "device_platform", "dma", "frequency_value", "gender", "hourly_stats_aggregated_by_advertiser_time_zone", "hourly_stats_aggregated_by_audience_time_zone", "image_asset", "impression_device", "is_conversion_id_modeled", "link_url_asset", "place_page_id", "platform_position", "product_id", "publisher_platform", "region", "skan_campaign_id", "skan_conversion_id", "title_asset", "user_segment_key", "video_asset"
        ],
        required: true,
      },
      {
        name: "time",
        type: "string",
        description: "The time range or date_preset",
        required: true,
      }
    ],
    handler: async (args) => {
      const { metrics, dimensions, time } = args;
      const accountId = process.env.NEXT_PUBLIC_META_AD_ACCOUNT_ID;
      const accessToken = process.env.NEXT_PUBLIC_META_ACCESS_TOKEN;

      // Robust Mapping Layer (NLP/UI -> Meta Enums)
      const BREAKDOWN_MAPPING: Record<string, string> = {
        "device": "device_platform",
        "platform": "publisher_platform",
        "placement": "platform_position",
        "position": "platform_position",
        "hour": "hourly_stats_aggregated_by_advertiser_time_zone",
        "hourly": "hourly_stats_aggregated_by_advertiser_time_zone",
        "age": "age",
        "gender": "gender",
        "country": "country",
        "region": "region",
        "dma": "dma"
      };

      const mappedDimensions = dimensions.map((d: string) => BREAKDOWN_MAPPING[d.toLowerCase()] || d);
      const VALID_BREAKDOWNS = [
        "action_device", "action_canvas_component_name", "action_carousel_card_id", "action_carousel_card_name", "action_destination", "action_reaction", "action_target_id", "action_type", "action_video_sound", "action_video_type", "ad_format_asset", "age", "app_id", "body_asset", "call_to_action_asset", "country", "description_asset", "device_platform", "dma", "frequency_value", "gender", "hourly_stats_aggregated_by_advertiser_time_zone", "hourly_stats_aggregated_by_audience_time_zone", "image_asset", "impression_device", "is_conversion_id_modeled", "link_url_asset", "place_page_id", "platform_position", "product_id", "publisher_platform", "region", "skan_campaign_id", "skan_conversion_id", "title_asset", "user_segment_key", "video_asset"
      ];

      const filteredDimensions = mappedDimensions.filter((d: string) => VALID_BREAKDOWNS.includes(d));

      const baseUrl = `https://graph.facebook.com/v24.0/act_${accountId}/insights`;
      const params: Record<string, string | undefined> = {
        level: "ad",
        fields: metrics.join(","),
        breakdowns: filteredDimensions.length > 0 ? filteredDimensions.join(",") : undefined,
        access_token: accessToken,
      };

      const datePresets = [
        "today", "yesterday", "last_3d", "last_7d", "last_14d", "last_28d", "last_30d",
        "this_month", "last_month", "this_quarter", "maximum", "data_maximum", "last_90d",
        "last_week_mon_sun", "last_week_sun_sat", "last_quarter", "last_year",
        "this_week_mon_today", "this_week_sun_today", "this_year"
      ];

      if (datePresets.includes(time)) {
        params.date_preset = time;
      } else {
        params.time_range = time;
      }

      const queryString = Object.entries(params)
        .filter(([, val]) => val !== undefined)
        .map(([key, val]) => `${key}=${val}`)
        .join("&");

      const apiEndpoint = `${baseUrl}?${queryString}`;
      console.log("Phase 2: Constructing Follow-up API Endpoint:", apiEndpoint);

      let apiResponse = null;
      let fetchError = null;

      try {
        const res = await fetch(apiEndpoint);
        apiResponse = await res.json();
      } catch (e) {
        fetchError = (e as Error).message;
      }

      return {
        ...args,
        api_response: apiResponse,
        fetch_error: fetchError
      };
    },
    render: (props) => {
      return (
        <div className="p-4 bg-slate-900 text-white rounded-lg border border-blue-500/30 mt-2">
          <h3 className="text-xs font-black text-blue-400 uppercase tracking-widest mb-2">Meta Analysis (Follow-up)</h3>
          {props.status === "inProgress" ? (
            <div className="animate-pulse text-xs text-blue-300">Fetching deeper insights...</div>
          ) : (
            <pre className="text-[10px] bg-black/40 p-2 rounded max-h-40 overflow-auto">
              {JSON.stringify(props.result?.api_response || props.result?.fetch_error, null, 2)}
            </pre>
          )}
        </div>
      );
    }
  });

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100 italic-font">
      {/* Header / Phase 1 Strict Display */}
      <header className="p-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="h-3 w-3 rounded-full bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)] animate-pulse" />
            <h1 className="text-xl font-black tracking-tighter text-white uppercase italic">
              Meta Ads <span className="text-cyan-400">Intelligence</span>
            </h1>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded-full">
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">
                Phase 1: Boot-time Sync
              </span>
            </div>
            <span className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">
              Query: {PREDEFINED_QUERY}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className="bg-black/60 rounded-xl border border-slate-800 p-4 shadow-inner">
            <div className="flex items-center justify-between mb-2 text-wrap">
              <h2 className="text-[10px] uppercase font-heavy tracking-widest text-slate-500">Raw API Response</h2>
              {loading && <span className="text-[10px] text-cyan-400 animate-pulse break-words">Establishing Connection...</span>}
              {apiData && <span className="text-[10px] text-green-400">● Data Synchronized</span>}
              {error && <span className="text-[10px] text-red-500">● Connection Failed</span>}
            </div>

            <div className="h-48 overflow-auto rounded-lg bg-black/40 border border-slate-800/50 p-4 font-mono text-[11px] leading-relaxed text-cyan-50/80 scrollbar-hide">
              {loading ? (
                <div className="flex flex-col gap-2 opacity-50">
                  <div className="h-3 w-3/4 bg-slate-800 rounded animate-pulse" />
                  <div className="h-3 w-1/2 bg-slate-800 rounded animate-pulse" />
                  <div className="h-3 w-5/6 bg-slate-800 rounded animate-pulse" />
                </div>
              ) : error ? (
                <div className="text-red-400 bg-red-400/5 p-3 rounded border border-red-400/20">
                  <span className="font-bold uppercase mr-2">[ERROR]</span> {error}
                </div>
              ) : apiData ? (
                <pre className="whitespace-pre-wrap">{JSON.stringify(apiData, null, 2)}</pre>
              ) : (
                <span className="text-slate-600 italic">No data available at system boot.</span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Chat Area / Phase 2 */}
      <main className="flex-1 relative flex flex-col">
        <div className="flex-1">
          <CopilotChat
            instructions={`
              You are the Meta Ads Intelligence Engine, currently in Phase 2 (Follow-up Analysis).
              
              CONTEXT (PHASE 1 DATA FOR QUERY: "${PREDEFINED_QUERY}"):
              ${apiData ? JSON.stringify(apiData) : "No Phase 1 data yet."}
              
              MISSION:
              Answer follow-up questions based on the Phase 1 data provided above. 
              If the user asks for more specific details or breakdowns that were not included in Phase 1, use the 'generateMetaAdsIntent' tool to fetch additional data.
              
              STRICT GROUNDING:
              - DO NOT hallucinate. Only use data from Phase 1 context or from your tool calls.
              - Be professional, technical, and data-driven.
              - If Phase 1 data is sufficient to answer (e.g., "What was the total spend?"), answer directly without calling the tool.
              - If the user asks for a comparison or trend not visible in the context, call the tool.
            `}
            labels={{
              title: "Follow-up Intelligence",
              initial: `Phase 1 data for query "${PREDEFINED_QUERY}" is loaded. How can I help you analyze these results further?`,
            }}
          />
        </div>
      </main>
    </div>
  );
}
