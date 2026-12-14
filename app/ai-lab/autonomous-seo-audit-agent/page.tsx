import { PilotGuide, pilotMetadata } from '@/components/ServicePilotGuide'

const route = 'ai-lab/autonomous-seo-audit-agent'
export const metadata = pilotMetadata(route)

export default function Page() {
  return <PilotGuide route={route} />
}
