import { PilotGuide, pilotMetadata } from '@/components/ServicePilotGuide'

const route = 'ai-financial-crime-detection-pro'
export const metadata = pilotMetadata(route)

export default function Page() {
  return <PilotGuide route={route} />
}
