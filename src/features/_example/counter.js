/** @param {number} state @param {{ type: string }} action */
export function exampleCounter(state = 0, action) {
  return action.type === 'example/increment' ? state + 1 : state;
}
