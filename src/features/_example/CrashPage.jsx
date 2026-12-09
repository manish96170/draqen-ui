/** Always throws while rendering: lets the e2e suite exercise the route error boundary. */
export default function CrashPage() {
  throw new Error('example crash');
}
