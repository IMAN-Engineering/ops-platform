//
// Copyright © 2026 IMAN Engineering.
//
// Licensed under the Eclipse Public License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License. You may
// obtain a copy of the License at https://www.eclipse.org/legal/epl-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
//
// See the License for the specific language governing permissions and
// limitations under the License.
//

import type { Doc, Mixin, Ref } from '@hcengineering/core'
import type { Ticket } from '@hcengineering/iman-core'
import type { Plugin } from '@hcengineering/platform'
import { plugin } from '@hcengineering/platform'

/**
 * Phase 0 device ticket — zero own fields. Proves the cross-plugin Mixin
 * pattern (a Mixin on iman-core.class.Ticket) compiles.
 * @public
 */
export interface DeviceTicket extends Ticket {}

/**
 * @public
 */
export const itopsId = 'itops' as Plugin

/**
 * @public
 */
const itops = plugin(itopsId, {
  app: {
    ITOps: '' as Ref<Doc>
  },
  mixin: {
    DeviceTicket: '' as Ref<Mixin<DeviceTicket>>
  }
})

/**
 * @public
 */
export default itops
