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

import activity from '@hcengineering/activity'
import { type Builder } from '@hcengineering/model'
import chunter from '@hcengineering/model-chunter'
import core from '@hcengineering/model-core'
import imanCore from '@hcengineering/iman-core'

import { TApprovalAction, TApprovalChain, TApprovalStep, TCatalogItem, TTicket } from './types'
import { defineRolesAndSpaceType } from './roles'
import { defineDefaultChains } from './chains'
import { defineCatalog } from './catalog'

export { imanCoreId } from '@hcengineering/iman-core'
export { default } from '@hcengineering/iman-core'
export * from './types'
export { imanCoreOperation } from './migration'

export function createModel (builder: Builder): void {
  builder.createModel(TTicket, TApprovalChain, TApprovalStep, TApprovalAction, TCatalogItem)

  // Sequence backing the auto-generated `ITO-N` ticket key (TypeIdentifier).
  builder.createDoc(
    core.class.CustomSequence,
    core.space.Model,
    {
      attachedTo: imanCore.class.Ticket,
      sequence: 0,
      prefix: 'ITO'
    },
    imanCore.sequence.Ticket
  )

  // Comments thread on tickets — register as an activity doc and mount the
  // chunter message input (gives the detail page a free comments thread).
  builder.mixin(imanCore.class.Ticket, core.class.Class, activity.mixin.ActivityDoc, {})
  builder.createDoc(activity.class.ActivityExtension, core.space.Model, {
    ofClass: imanCore.class.Ticket,
    components: { input: { component: chunter.component.ChatMessageInput } }
  })

  defineRolesAndSpaceType(builder)

  defineDefaultChains(builder)

  defineCatalog(builder)
}
