import { permanentRedirect } from 'next/navigation'

export default function buildFailureExplainerPage() {
  permanentRedirect('/apps/build-failure-review.html')
}
