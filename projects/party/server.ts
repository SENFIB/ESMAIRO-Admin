import { defineModule } from '../../worker/module';
import { mockAdapter } from './mock/adapter';

// The only active implementation. No bindings or outbound calls.
export default defineModule(mockAdapter);
