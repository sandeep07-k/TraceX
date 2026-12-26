export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'UNKNOWN' | string;

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  storage_mode?: string;
}

export interface AttachmentInfo {
  filename: string;
  content_type?: string | null;
  size?: number | null;
}

export interface EmailInfo {
  sender?: string | null;
  sender_email?: string | null;
  recipients: string[];
  cc: string[];
  bcc: string[];
  subject?: string | null;
  date?: string | null;
  reply_to?: string | null;
  reply_to_email?: string | null;
  return_path?: string | null;
  message_id?: string | null;
  received_headers: string[];
  text_body: string;
  html_body: string;
  urls: string[];
  attachments: AttachmentInfo[];
  authentication_results: string[];
  received_spf: string[];
  dkim_signatures: string[];
}

export interface Finding {
  type: string;
  severity: string;
  message: string;
  evidence: Record<string, unknown>;
}

export interface HeaderEndpoint {
  email?: string | null;
  domain?: string | null;
}

export interface HeaderRelayHop {
  hop: number;
  raw: string;
  ips: string[];
}

export interface HeaderForensics {
  sender: HeaderEndpoint;
  reply_to: HeaderEndpoint;
  return_path: HeaderEndpoint;
  message_id?: string | null;
  reply_to_mismatch: boolean;
  return_path_mismatch: boolean;
  reply_return_path_mismatch: boolean;
  received_header_count: number;
  received_ips: string[];
  relay_chain: HeaderRelayHop[];
  findings: Finding[];
  finding_count: number;
}

export interface AuthenticationCheck {
  status: string;
  verified: boolean;
  source?: string | null;
  confidence: number;
  evidence: Record<string, unknown>[];
}

export interface DKIMAuthenticationCheck extends AuthenticationCheck {
  signatures: Record<string, unknown>[];
}

export interface EmailAuthentication {
  spf: AuthenticationCheck;
  dkim: DKIMAuthenticationCheck;
  dmarc: AuthenticationCheck;
  findings: Record<string, unknown>[];
}

export interface ThreatCategory {
  detected: boolean;
  score: number;
  indicators: string[];
  evidence: Record<string, unknown>[];
  confidence: number;
}

export interface URLAnalysisItem {
  url?: string;
  domain?: string;
  scheme?: string;
  suspicious?: boolean;
  is_suspicious?: boolean;
  score?: number;
  risk_score?: number;
  reasons?: string[];
  indicators?: string[];
  [key: string]: unknown;
}

export interface URLAnalysis {
  count: number;
  suspicious_count: number;
  results: URLAnalysisItem[];
}

export interface ThreatAnalysis {
  overall_score: number;
  overall_level: RiskLevel;
  phishing: ThreatCategory;
  bec: ThreatCategory;
  impersonation: ThreatCategory;
  urls: URLAnalysis;
}

export interface RiskEvidence {
  code: string;
  category: string;
  severity: string;
  score_contribution: number;
  message: string;
}

export interface RiskComponents {
  header_forensics: number;
  authentication: number;
  phishing: number;
  bec: number;
  impersonation: number;
  url_analysis: number;
  ai_analysis: number;
}

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  components: RiskComponents;
  evidence: RiskEvidence[];
  explanations: RiskEvidence[];
  evidence_count: number;
}

export interface AIPrediction {
  label: string;
  phishing_probability: number;
  legitimate_probability: number;
  confidence: number;
}

export interface AILanguagePattern {
  category: string;
  matches: string[];
}

export interface AIAnalysis {
  model: string;
  prediction: AIPrediction;
  language_patterns: AILanguagePattern[];
}

export interface IOC {
  type: string;
  value: string;
  source: string;
  confidence: number;
  algorithm?: string | null;
}

export interface IOCCollection {
  ips: IOC[];
  domains: IOC[];
  urls: IOC[];
  hashes: IOC[];
  all: IOC[];
  total: number;
}

export interface IntelligenceResult {
  iocs: IOCCollection;
  enrichment: {
    ips?: Array<{
      ip: string;
      local?: Record<string, unknown>;
      virustotal?: Record<string, unknown>;
      abuseipdb?: Record<string, unknown>;
    }>;
    domains?: Array<{
      domain: string;
      local?: Record<string, unknown>;
      virustotal?: Record<string, unknown>;
    }>;
    urls?: Array<{
      url: string;
      virustotal?: Record<string, unknown>;
    }>;
    [key: string]: unknown;
  };
}

export interface RelayHop {
  hop: number;
  raw: string;
  from_host?: string | null;
  by_host?: string | null;
  ips: string[];
  timestamp?: string | null;
}

export interface RelayTrace {
  header_count: number;
  hop_count: number;
  relay_chain: RelayHop[];
  relay_ips: string[];
  trace_available: boolean;
}

export interface CorrelationRelationship {
  type?: string;
  severity?: string;
  message?: string;
  entities?: Array<{ type?: string; value?: string }>;
  [key: string]: unknown;
}

export interface CorrelationResult {
  relationships: CorrelationRelationship[];
  relationship_count: number;
  highest_severity: string;
}

export interface GraphNode {
  id: string;
  type: string;
  label: string;
  value?: string | null;
  metadata: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
  metadata: Record<string, unknown>;
}

export interface ForensicGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  node_count: number;
  edge_count: number;
}

export interface AnalysisPayload {
  source_filename?: string;
  email: EmailInfo;
  header_forensics: HeaderForensics;
  authentication: EmailAuthentication;
  threat_analysis: ThreatAnalysis;
  risk: RiskAssessment;
  ai_analysis: AIAnalysis;
  intelligence: IntelligenceResult;
  relay_trace: RelayTrace;
  correlation: CorrelationResult;
  forensic_graph: ForensicGraph;
}

export interface EmailAnalysisResponse extends AnalysisPayload {
  success: boolean;
  case_id: string;
  filename: string;
}

export interface CaseSummary {
  case_id: string;
  title: string;
  status: string;
  risk_score: number;
  risk_level: RiskLevel;
  created_at: string;
  updated_at: string;
}

export interface CaseDetail extends CaseSummary {
  analysis: Partial<AnalysisPayload>;
}

export interface ReportResponse {
  success: boolean;
  case_id: string;
  filename: string;
  report_path: string;
  message: string;
}
