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

import type { AttachedDoc, Class, Doc, Markup, Ref } from '@hcengineering/core'
import type { Plugin } from '@hcengineering/platform'
import { plugin } from '@hcengineering/platform'

/**
 * Lifecycle status of an internal-ops ticket.
 * @public
 */
export type TicketStatus = 'DRAFT' | 'SUBMITTED' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'COMPLETED'

/**
 * Shared base for all internal-ops tickets. Domain plugins (itops, hr, ...) mix in their own fields.
 * @public
 */
export interface Ticket extends AttachedDoc {
  type: string
  status: TicketStatus
  title: string
  description: Markup
}

// NOTE: ApprovalChain / ApprovalStep / ApprovalAction are Phase 1 work.
// Phase 0 only RESERVES their Symbol IDs below — no interfaces or Classes yet.

/**
 * @public
 */
export const imanCoreId = 'iman-core' as Plugin

/**
 * A role available across the internal-ops platform.
 * @public
 */
export interface ImanRole {
  key: string
  displayName: string
}

/**
 * Authoritative Phase 0 role data. Domain plugins import this const.
 * RBAC enforcement and real role Docs are deferred to Phase 1.
 * @public
 */
export const IMAN_ROLES: readonly ImanRole[] = [
  { key: 'ADMIN', displayName: 'Admin' },
  { key: 'HELPDESK', displayName: 'HelpDesk' },
  { key: 'HR', displayName: 'HR' },
  { key: 'VP_MGMT', displayName: 'VP / Middle Management' },
  { key: 'CISO', displayName: 'CISO' },
  { key: 'EMPLOYEE', displayName: 'Employee' }
] as const

/**
 * @public
 */
const imanCore = plugin(imanCoreId, {
  class: {
    Ticket: '' as Ref<Class<Ticket>>,
    // Reserved for Phase 1 — Classes not implemented yet.
    ApprovalChain: '' as Ref<Class<Doc>>,
    ApprovalStep: '' as Ref<Class<Doc>>,
    ApprovalAction: '' as Ref<Class<Doc>>
  },
  role: {
    // Reserved as Ref<Doc> placeholders; Phase 1 retypes to Ref<Role> when the
    // SpaceType / RBAC machinery lands. No Role Docs are seeded in Phase 0.
    Admin: '' as Ref<Doc>,
    HelpDesk: '' as Ref<Doc>,
    HR: '' as Ref<Doc>,
    VPMgmt: '' as Ref<Doc>,
    CISO: '' as Ref<Doc>,
    Employee: '' as Ref<Doc>
  }
})

/**
 * @public
 */
export default imanCore
