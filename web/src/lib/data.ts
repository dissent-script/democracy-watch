import indexData from "../../public/data/index.json";

export type IndexData = typeof indexData;

const sessionModules = import.meta.glob("../../public/data/sessions/*.json", {
  eager: true,
}) as Record<string, { default: SessionDetail }>;

const mpModules = import.meta.glob("../../public/data/mps/*.json", {
  eager: true,
}) as Record<string, { default: MpDetail }>;

export type SessionDetail = {
  id: string;
  number: number;
  date: string;
  slot: string;
  status: string;
  provisional: boolean;
  html_url: string;
  pdf_url: string;
  excused_list_found: boolean;
  votes: Array<{
    number: number;
    title: string;
    yes: string[];
    no: string[];
    abstain: string[];
    unmatched: string[];
  }>;
  attendance: Array<{
    id: string;
    slug: string;
    name: string;
    party: string;
    status: string;
    votes_taken: number;
    vote_count: number;
    participation_rate: number | null;
    excuse_reason: string | null;
  }>;
};

export type MpDetail = {
  id: string;
  slug: string;
  first_name: string;
  last_name: string;
  party: string;
  language: string;
  mandate_start: string | null;
  mandate_end: string | null;
  source_url: string;
  photo: string | null;
  stats: IndexData["members"][number] | Record<string, never>;
  history: Array<{
    session_id: string;
    date: string;
    slot: string;
    vote_count: number;
    status: string;
    votes_taken: number;
    vote_count: number;
    participation_rate: number | null;
    excuse_reason: string | null;
  }>;
};

export function getIndex(): IndexData {
  return indexData;
}

export function getSession(id: string): SessionDetail | undefined {
  const entry = Object.entries(sessionModules).find(([path]) => path.endsWith(`/${id}.json`));
  return entry?.[1].default;
}

export function getMp(slug: string): MpDetail | undefined {
  const entry = Object.entries(mpModules).find(([path]) => path.endsWith(`/${slug}.json`));
  return entry?.[1].default;
}

export function memberName(id: string): string {
  const member = indexData.members.find((row) => row.id === id);
  if (!member) return id;
  return `${member.first_name} ${member.last_name}`;
}

export function memberSlug(id: string): string | undefined {
  return indexData.members.find((row) => row.id === id)?.slug ?? undefined;
}
