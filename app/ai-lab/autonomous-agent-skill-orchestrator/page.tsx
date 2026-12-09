import { PilotGuide, pilotMetadata } from '@/components/ServicePilotGuide'

const route = 'ai-lab/autonomous-agent-skill-orchestrator'
export const metadata = pilotMetadata(route)

export default function Page() {
  return <PilotGuide route={route} />
}
