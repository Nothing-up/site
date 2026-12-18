// Focused public/member API schema subset used by site (extracted from engine OpenAPI).
// Replaces the 12,983-LOC full private+public api.gen.ts dump.

export interface components {
    schemas: {
        ChatCheckpoint: {
            /** Step */
            step: number;
            /** Bpb */
            bpb?: number | null;
            /** Stopped */
            stopped?: number | null;
        };
        ChatFacts: {
            /** Context */
            context?: number | null;
            /** Tuning */
            tuning?: string | null;
            /** Chat Template */
            chat_template?: boolean | null;
        } & {
            [key: string]: unknown;
        };
        ChatModel: {
            /** Kind */
            kind?: string | null;
            /** Model */
            model?: string | null;
            /** Name */
            name?: string | null;
            /** Ship Key */
            ship_key?: string | null;
            /** Label */
            label?: string | null;
            /** Params */
            params?: number | null;
            /** Lab */
            lab?: string | null;
            /** Lab Name */
            lab_name?: string | null;
            /** Flag */
            flag?: string | null;
            /** Flag Name */
            flag_name?: string | null;
            /** Harbour */
            harbour?: string | null;
            /** Read */
            read?: boolean | null;
            /** Chained */
            chained?: boolean | null;
            /** Pinned */
            pinned?: string | boolean | null;
            /** Available */
            available?: boolean | null;
            /** Talks */
            talks?: boolean | null;
            /** Testable */
            testable?: boolean | null;
            /** Checkpoints */
            checkpoints?: components["schemas"]["ChatCheckpoint"][] | null;
            facts?: components["schemas"]["ChatFacts"] | null;
            /** Run */
            run?: {
                [key: string]: unknown;
            } | null;
        } & {
            [key: string]: unknown;
        };
        FleetBenchmark: {
            /** Key */
            key: string;
            /** Name */
            name: string;
            /** Publisher */
            publisher: string;
            /** Category */
            category: string;
            /** Primary Metric */
            primary_metric: string;
            /** Better */
            better: string;
            /**
             * Version
             * @default
             */
            version: string;
            /**
             * Description
             * @default
             */
            description: string;
            /**
             * Is Industry Standard
             * @default true
             */
            is_industry_standard: boolean;
            /**
             * Scored Models
             * @default 0
             */
            scored_models: number;
            /** Leader Model */
            leader_model?: string | null;
            /** Leader Org */
            leader_org?: string | null;
            /** Leader Kind */
            leader_kind?: string | null;
            /** Leader Value */
            leader_value?: number | null;
        };
        FleetLeaderboardEntry: {
            /** Benchmark Key */
            benchmark_key: string;
            /** Rank */
            rank: number;
            /** Model Key */
            model_key: string;
            /** Variant Key */
            variant_key: string;
            /** Kind */
            kind: string;
            /** Model Name */
            model_name: string;
            /** Org */
            org: string;
            /** Params M */
            params_m?: number | null;
            /**
             * Base
             * @default
             */
            base: string;
            /**
             * Tuning
             * @default
             */
            tuning: string;
            /** Hf Repo */
            hf_repo?: string | null;
            /** Step */
            step?: number | null;
            /** Value */
            value: number;
            /** Se */
            se?: number | null;
            /** N */
            n?: number | null;
            /**
             * Clean
             * @default
             */
            clean: string;
            /** Read At */
            read_at?: string | null;
        };
        FleetLeaderboardResponse: {
            summary: components["schemas"]["FleetLeaderboardSummary"];
            /** Benchmarks */
            benchmarks: components["schemas"]["FleetBenchmark"][];
            /** Models */
            models: components["schemas"]["FleetModel"][];
            /** Scores */
            scores: components["schemas"]["FleetLeaderboardEntry"][];
            /** Standard */
            standard?: components["schemas"]["FleetStandardCheck"][];
            /** Standard Readings */
            standard_readings?: components["schemas"]["FleetStandardReading"][];
        };
        FleetStandardCheck: {
            /** Key */
            key: string;
            /** Name */
            name: string;
            /** About */
            about: string;
            /** Target */
            target: number;
            /** Benchmark Key */
            benchmark_key: string;
            /** Metric */
            metric: string;
        };
        FleetStandardReading: {
            /** Check */
            check: string;
            /** Model Key */
            model_key: string;
            /** Variant Key */
            variant_key: string;
            /** Value */
            value: number;
            /** Se */
            se?: number | null;
            /** N */
            n?: number | null;
            /** Read At */
            read_at?: string | null;
        };
        FleetLeaderboardSummary: {
            /** Total Benchmarks */
            total_benchmarks: number;
            /** Industry Benchmarks */
            industry_benchmarks: number;
            /** House Benchmarks */
            house_benchmarks: number;
            /** Total Models */
            total_models: number;
            /** Ship Models */
            ship_models: number;
            /** Outside Models */
            outside_models: number;
            /** Sub 300M Models */
            sub_300m_models: number;
            /** Total Scores */
            total_scores: number;
            /** Updated At */
            updated_at?: string | null;
        };
        FleetModel: {
            /** Model Key */
            model_key: string;
            /** Kind */
            kind: string;
            /** Name */
            name: string;
            /** Org */
            org: string;
            /** Params M */
            params_m?: number | null;
            /**
             * Variants
             * @default []
             */
            variants: components["schemas"]["FleetModelVariant"][];
            /**
             * Benchmarks Scored
             * @default 0
             */
            benchmarks_scored: number;
            /**
             * Industry Scored
             * @default 0
             */
            industry_scored: number;
        };
        FleetModelVariant: {
            /** Variant Key */
            variant_key: string;
            /**
             * Base
             * @default
             */
            base: string;
            /**
             * Tuning
             * @default base
             */
            tuning: string;
            /** Params M */
            params_m?: number | null;
            /** Run Id */
            run_id?: string | null;
            /** Hf Repo */
            hf_repo?: string | null;
        };
        LadderHarbour: {
            /** Key */
            key: string;
            /** Ordinal */
            ordinal?: number | null;
            /** Name */
            name?: string | null;
            /** Lane */
            lane?: string | null;
            /** Where */
            where?: string | null;
        } & {
            [key: string]: unknown;
        };
        LadderLab: {
            /** Key */
            key: string;
            /** Name */
            name?: string | null;
            /** Flag */
            flag?: string | null;
        } & {
            [key: string]: unknown;
        };
        LadderQueueLine: {
            /** Name */
            name: string;
            /** Status */
            status?: string | null;
        } & {
            [key: string]: unknown;
        };
        LadderResponse: {
            /** Rungs */
            rungs: components["schemas"]["LadderRung"][];
            /** Runs */
            runs: components["schemas"]["LadderRun"][];
            /** Queue */
            queue: components["schemas"]["LadderQueueLine"][];
            /** External */
            external: {
                [key: string]: unknown;
            }[];
            /** Harbours */
            harbours: components["schemas"]["LadderHarbour"][];
            /** Foreign */
            foreign: {
                [key: string]: unknown;
            }[];
            /** Labs */
            labs: components["schemas"]["LadderLab"][];
        } & {
            [key: string]: unknown;
        };
        LadderRun: {
            /** Run Id */
            run_id?: string | null;
            /** Name */
            name?: string | null;
            /** Ship Key */
            ship_key?: string | null;
            /** Preset */
            preset?: string | null;
        } & {
            [key: string]: unknown;
        };
        LadderRung: {
            /** Preset */
            preset: string;
            /** Name */
            name?: string | null;
            /** Role */
            role?: string | null;
        } & {
            [key: string]: unknown;
        };
        RunSummary: {
            /** Run Id */
            run_id: string;
            /** Status */
            status: string;
            /** Name */
            name?: string | null;
            /** Ship */
            ship?: string | null;
            /** Started */
            started?: string | null;
            /** Finished */
            finished?: string | null;
            /** Tokens Seen */
            tokens_seen?: number | null;
            /** Wall Minutes */
            wall_minutes?: number | null;
            /** Commit */
            commit?: string | null;
            /** Hardware */
            hardware?: string | null;
            /** Preset */
            preset?: string | null;
            /** Seed */
            seed?: number | null;
            /** Hole Bpb Mean */
            hole_bpb_mean?: number | null;
        } & {
            [key: string]: unknown;
        };
        SponsorPoolBadge: {
            /** Pool Id */
            pool_id: string;
            /** Partner Name */
            partner_name: string;
            /** Operator */
            operator: string;
            /** Facility */
            facility: string;
            /** City */
            city: string;
            /** State */
            state: string;
            /** Country */
            country: string;
            /** Cooling */
            cooling: string;
            /** Pue */
            pue?: number | null;
            /** Cohort Label */
            cohort_label: string;
            /** Badge Tagline */
            badge_tagline: string;
            /** Website Url */
            website_url: string;
            /** Pool Aud */
            pool_aud: number;
            /** Per Founder Monthly Aud */
            per_founder_monthly_aud: number;
            /**
             * Active
             * @default true
             */
            active: boolean;
            /**
             * Is Default Founder Pool
             * @default false
             */
            is_default_founder_pool: boolean;
        };
        TrainingQuotaCategory: {
            /** Spent Usd */
            spent_usd: number;
            /**
             * Spent Aud
             * @default 0
             */
            spent_aud: number;
            /** Hires */
            hires: number;
            /** Hours */
            hours: number;
        };
        TrainingQuotaReport: {
            /** Username */
            username: string | null;
            /** Role */
            role: string;
            /** Role Label */
            role_label: string;
            /** Month */
            month: string;
            /** Month Label */
            month_label: string;
            /** Available Months */
            available_months: string[];
            /**
             * Currency
             * @default AUD
             */
            currency: string;
            /**
             * Usd To Aud
             * @default 1.55
             */
            usd_to_aud: number;
            /** Quota Usd */
            quota_usd: number;
            /** Spent Usd */
            spent_usd: number;
            /** Remaining Usd */
            remaining_usd: number;
            /** Utilization Pct */
            utilization_pct: number;
            /**
             * Quota Aud
             * @default 0
             */
            quota_aud: number;
            /**
             * Spent Aud
             * @default 0
             */
            spent_aud: number;
            /**
             * Remaining Aud
             * @default 0
             */
            remaining_aud: number;
            /**
             * Utilization Aud Pct
             * @default 0
             */
            utilization_aud_pct: number;
            sponsor?: components["schemas"]["SponsorPoolBadge"] | null;
            /** By Category */
            by_category: {
                [key: string]: components["schemas"]["TrainingQuotaCategory"];
            };
            /** By Size */
            by_size: components["schemas"]["TrainingQuotaSizeRow"][];
            /** Runs */
            runs: components["schemas"]["TrainingQuotaRun"][];
        };
        TrainingQuotaRun: {
            /** Name */
            name: string;
            /** Instance */
            instance: number;
            /** Gpu */
            gpu: string;
            /**
             * Provider
             * @default vast
             */
            provider: string;
            /** Size Key */
            size_key: string;
            /** Category */
            category: string;
            /** Cost Usd */
            cost_usd: number;
            /**
             * Cost Aud
             * @default 0
             */
            cost_aud: number;
            /** Hours */
            hours: number;
            /** Status */
            status: string;
            /** Started */
            started: string;
        };
        TrainingQuotaSizeRow: {
            /** Size Key */
            size_key: string;
            /** Label */
            label: string;
            /** Experiments Usd */
            experiments_usd: number;
            /** Pretraining Usd */
            pretraining_usd: number;
            /** Posttraining Usd */
            posttraining_usd: number;
            /** Total Usd */
            total_usd: number;
            /**
             * Experiments Aud
             * @default 0
             */
            experiments_aud: number;
            /**
             * Pretraining Aud
             * @default 0
             */
            pretraining_aud: number;
            /**
             * Posttraining Aud
             * @default 0
             */
            posttraining_aud: number;
            /**
             * Total Aud
             * @default 0
             */
            total_aud: number;
            /** Hires */
            hires: number;
            /** Hours */
            hours: number;
        };
    };
}
