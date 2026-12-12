import { z } from 'zod';
import { ApiError } from '../../worker/module';
import type { DemoView } from './contract';

const login = z.strictObject({ practice: z.literal(true) });
const action = z.strictObject({ type: z.literal('increment') });
export const mock = {
  login(input: unknown) {
    if (!login.safeParse(input).success) throw new ApiError(401, 'login');
    return { count: 0 };
  },
  read(state?: { count: number }): DemoView {
    return { signedIn: !!state, count: state?.count ?? 0 };
  },
  act(state: { count: number }, input: unknown) {
    if (!action.safeParse(input).success) throw new ApiError(400, 'invalid');
    state.count++;
  },
};
