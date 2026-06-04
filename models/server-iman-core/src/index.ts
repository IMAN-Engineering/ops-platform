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

import core from '@hcengineering/core'
import { type Builder } from '@hcengineering/model'
import imanCore from '@hcengineering/iman-core'
import serverCore from '@hcengineering/server-core'
import serverImanCore from '@hcengineering/server-iman-core'

export { serverImanCoreId } from '@hcengineering/server-iman-core'

export function createModel (builder: Builder): void {
  // Sync trigger: route a ticket through its chain on DRAFT → SUBMITTED.
  builder.createDoc(serverCore.class.Trigger, core.space.Model, {
    trigger: serverImanCore.trigger.OnTicketSubmit,
    txMatch: {
      _class: core.class.TxUpdateDoc,
      objectClass: imanCore.class.Ticket
    }
  })

  // Sync trigger: enforce eligibility and advance the chain on each decision.
  builder.createDoc(serverCore.class.Trigger, core.space.Model, {
    trigger: serverImanCore.trigger.OnApprovalAction,
    txMatch: {
      _class: core.class.TxCreateDoc,
      objectClass: imanCore.class.ApprovalAction
    }
  })
}
