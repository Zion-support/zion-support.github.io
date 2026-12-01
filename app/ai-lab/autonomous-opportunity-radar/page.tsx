import { redirect } from 'next/navigation'

// GitHub Pages and the Next.js entry point use the same static planner.
export default function OpportunityRadarPage() {
  redirect('/ai-lab/autonomous-opportunity-radar/index.html')
}
