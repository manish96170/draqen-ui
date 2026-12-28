// The generated RTK Query endpoints this feature uses, in one lazy module (generated/<tag>.ts, never edited).
import { enhancedApi as gates } from '../../platform/api/generated/gates';
import { enhancedApi as navigation } from '../../platform/api/generated/navigation';
import { enhancedApi as statuses } from '../../platform/api/generated/statuses';
import { enhancedApi as workflows } from '../../platform/api/generated/workflows';

export const workflowsApi = workflows.endpoints;
export const statusesApi = statuses.endpoints;
export const gatesApi = gates.endpoints;
export const navigationApi = navigation.endpoints;
