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

import type {
  AccountUuid,
  AttachedDoc,
  Class,
  CustomSequence,
  Doc,
  Markup,
  Mixin,
  Ref,
  Role,
  SpaceType,
  SpaceTypeDescriptor,
  Timestamp,
  TypedSpace
} from '@hcengineering/core'
import type { Plugin } from '@hcengineering/platform'
import { plugin } from '@hcengineering/platform'

/**
 * Lifecycle status of an internal-ops ticket. Phase 1 does NOT enforce a state
 * machine — any transition is allowed; Phase 1.5 locks it down.
 * @public
 */
export type TicketStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'IN_FULFILLMENT'
  | 'ON_HOLD'
  | 'COMPLETED'
  | 'CANCELLED'

/**
 * @public
 */
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

/**
 * Step execution mode. Phase 1 supports SEQUENTIAL only; PARALLEL is Phase 1.5.
 * @public
 */
export type ApprovalStepMode = 'SEQUENTIAL'

/**
 * Who can act on a step. Phase 1 supports ROLE | USER; MANAGER / DEPT_HEAD /
 * DYNAMIC are Phase 1.5.
 * @public
 */
export type ApproverType = 'ROLE' | 'USER'

/**
 * Phase 1 supports APPROVED | REJECTED; DELEGATED is Phase 1.5.
 * @public
 */
export type ApprovalDecision = 'APPROVED' | 'REJECTED'

/**
 * Shared base for all internal-ops tickets. Domain plugins (itops, hr, ...) mix
 * in their own fields onto this Class.
 * @public
 */
export interface Ticket extends AttachedDoc {
  type: string // discriminator, e.g. 'DEVICE' | 'ACCESS' | 'PURCHASE' | 'RFC'
  key: string // auto-generated human-readable id, e.g. 'ITO-1234'
  status: TicketStatus
  priority: TicketPriority
  title: string
  description: Markup
  justification?: Markup
  requester: AccountUuid
  onBehalfOf?: AccountUuid
  assignee?: AccountUuid
  watchers: AccountUuid[]
  chain?: Ref<ApprovalChain> // resolved at submit
  currentStep?: Ref<ApprovalStep> // pointer into the chain
  slaDueAt?: Timestamp
  completedAt?: Timestamp
}

/**
 * An ordered approval workflow bound to a ticket type.
 * @public
 */
export interface ApprovalChain extends Doc {
  name: string
  ticketType: string // matches Ticket.type (exact string match in Phase 1)
  version: number // incremented on save; snapshotting is Phase 1.5
  isActive: boolean // only one active chain per ticketType in Phase 1
  steps: Ref<ApprovalStep>[] // ordered
}

/**
 * A single step within an ApprovalChain.
 * @public
 */
export interface ApprovalStep extends Doc {
  chain: Ref<ApprovalChain>
  order: number // 0-indexed
  mode: ApprovalStepMode
  approverType: ApproverType
  approverRef: Ref<Role> | AccountUuid // discriminated by approverType
  requiredApprovals: number // always 1 in Phase 1
  slaHours?: number // recorded, not yet acted on
}

/**
 * Append-only record of a decision taken against a step.
 * @public
 */
export interface ApprovalAction extends Doc {
  ticket: Ref<Ticket>
  step?: Ref<ApprovalStep> // absent for system rejections (e.g. no matching chain)
  approver: AccountUuid
  decision: ApprovalDecision
  comment?: string
  decidedAt: Timestamp
}

/**
 * Space holding ITOps tickets and the role→member assignment for eligibility.
 * @public
 */
export interface ITOpsSpace extends TypedSpace {}

/**
 * Kind of catalog entry. Phase 2 only uses DEVICE_MODEL; APP / VENDOR are
 * placeholders for future domain plugins.
 * @public
 */
export type CatalogKind = 'DEVICE_MODEL' | 'APP' | 'VENDOR'

/**
 * Free-form JSONB-style attributes. Phase 2 only reads category / image; each
 * domain layers its own typed wrapper on top.
 * @public
 */
export interface CatalogAttrs {
  category?: string
  image?: string
  [key: string]: unknown
}

/**
 * Shared catalog entry (device models, apps, vendors). Lives in iman-core
 * because multiple domain plugins consume it.
 * @public
 */
export interface CatalogItem extends Doc {
  kind: CatalogKind
  name: string
  description?: string
  attrs: CatalogAttrs
  active: boolean
}

/**
 * @public
 */
export const imanCoreId = 'iman-core' as Plugin

/**
 * @public
 */
const imanCore = plugin(imanCoreId, {
  class: {
    Ticket: '' as Ref<Class<Ticket>>,
    ApprovalChain: '' as Ref<Class<ApprovalChain>>,
    ApprovalStep: '' as Ref<Class<ApprovalStep>>,
    ApprovalAction: '' as Ref<Class<ApprovalAction>>,
    ITOpsSpace: '' as Ref<Class<ITOpsSpace>>,
    CatalogItem: '' as Ref<Class<CatalogItem>>
  },
  mixin: {
    // RolesAssignment holder — the SpaceType's targetClass.
    ITOpsSpaceTypeData: '' as Ref<Mixin<ITOpsSpace>>
  },
  role: {
    Admin: '' as Ref<Role>,
    HelpDesk: '' as Ref<Role>,
    HR: '' as Ref<Role>,
    VPMgmt: '' as Ref<Role>,
    CISO: '' as Ref<Role>,
    Employee: '' as Ref<Role>
  },
  descriptor: {
    ITOpsTickets: '' as Ref<SpaceTypeDescriptor>
  },
  spaceType: {
    ITOpsTickets: '' as Ref<SpaceType>
  },
  space: {
    ITOps: '' as Ref<ITOpsSpace>
  },
  sequence: {
    Ticket: '' as Ref<CustomSequence>
  }
})

/**
 * A role available across the internal-ops platform, with its resolved Doc ref.
 * @public
 */
export interface ImanRole {
  key: string
  displayName: string
  ref: Ref<Role>
}

/**
 * Authoritative role list. Domain plugins import this const; `ref` resolves to
 * the seeded core.class.Role doc so code can do e.g. `IMAN_ROLES[1].ref`.
 * @public
 */
export const IMAN_ROLES: readonly ImanRole[] = [
  { key: 'ADMIN', displayName: 'Admin', ref: imanCore.role.Admin },
  { key: 'HELPDESK', displayName: 'HelpDesk', ref: imanCore.role.HelpDesk },
  { key: 'HR', displayName: 'HR', ref: imanCore.role.HR },
  { key: 'VP_MGMT', displayName: 'VP / Middle Management', ref: imanCore.role.VPMgmt },
  { key: 'CISO', displayName: 'CISO', ref: imanCore.role.CISO },
  { key: 'EMPLOYEE', displayName: 'Employee', ref: imanCore.role.Employee }
] as const

/**
 * @public
 */
export default imanCore
