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

import type { Markup } from '@hcengineering/core'
import { type Builder, Model, Prop, TypeMarkup, TypeString } from '@hcengineering/model'
import core, { TAttachedDoc } from '@hcengineering/model-core'
import { getEmbeddedLabel } from '@hcengineering/platform'
import imanCore, { type Ticket, type TicketStatus } from '@hcengineering/iman-core'

export { imanCoreId } from '@hcengineering/iman-core'
export { default } from '@hcengineering/iman-core'

/**
 * Phase 0 Ticket skeleton — shared base Class for all internal-ops tickets.
 * Domain plugins attach Mixins (e.g. itops.DeviceTicket) onto this Class.
 * @public
 */
@Model(imanCore.class.Ticket, core.class.AttachedDoc)
export class TTicket extends TAttachedDoc implements Ticket {
  @Prop(TypeString(), getEmbeddedLabel('Type'))
    type!: string

  @Prop(TypeString(), getEmbeddedLabel('Status'))
    status!: TicketStatus

  @Prop(TypeString(), getEmbeddedLabel('Title'))
    title!: string

  @Prop(TypeMarkup(), getEmbeddedLabel('Description'))
    description!: Markup
}

export function createModel (builder: Builder): void {
  builder.createModel(TTicket)

  // The 6 roles are reserved as Symbol IDs in @hcengineering/iman-core and
  // surfaced as the IMAN_ROLES const. No core.class.Role Docs are seeded in
  // Phase 0 — RBAC (SpaceType + permissions) is Phase 1 work.
}
