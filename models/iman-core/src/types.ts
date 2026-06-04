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

import {
  type AccountUuid,
  type Domain,
  DOMAIN_MODEL,
  IndexKind,
  type Markup,
  type Ref,
  type Role,
  type RolesAssignment,
  type Timestamp
} from '@hcengineering/core'
import {
  ArrOf,
  Index,
  Mixin,
  Model,
  Prop,
  ReadOnly,
  TypeAccountUuid,
  TypeBoolean,
  TypeDate,
  TypeIdentifier,
  TypeMarkup,
  TypeNumber,
  TypeRecord,
  TypeRef,
  TypeString
} from '@hcengineering/model'
import core, { TAttachedDoc, TDoc, TTypedSpace } from '@hcengineering/model-core'
import { getEmbeddedLabel } from '@hcengineering/platform'
import imanCore, {
  type ApprovalAction,
  type ApprovalChain,
  type ApprovalDecision,
  type ApprovalStep,
  type ApprovalStepMode,
  type ApproverType,
  type CatalogAttrs,
  type CatalogItem,
  type CatalogKind,
  type ITOpsSpace,
  type Ticket,
  type TicketPriority,
  type TicketStatus
} from '@hcengineering/iman-core'

/**
 * Runtime domain for ITOps tickets and approval actions.
 * @public
 */
export const DOMAIN_IMAN = 'iman' as Domain

/**
 * Shared base Class for all internal-ops tickets. Domain plugins attach Mixins
 * (e.g. itops.DeviceTicket). Phase 1 does not enforce a status state machine.
 * @public
 */
@Model(imanCore.class.Ticket, core.class.AttachedDoc, DOMAIN_IMAN)
export class TTicket extends TAttachedDoc implements Ticket {
  @Prop(TypeString(), getEmbeddedLabel('Type'))
  @Index(IndexKind.Indexed)
    type!: string

  @Prop(TypeIdentifier(imanCore.sequence.Ticket), getEmbeddedLabel('Key'))
  @Index(IndexKind.Indexed)
  @ReadOnly()
    key!: string

  @Prop(TypeString(), getEmbeddedLabel('Status'))
  @Index(IndexKind.Indexed)
    status!: TicketStatus

  @Prop(TypeString(), getEmbeddedLabel('Priority'))
    priority!: TicketPriority

  @Prop(TypeString(), getEmbeddedLabel('Title'))
  @Index(IndexKind.FullText)
    title!: string

  @Prop(TypeMarkup(), getEmbeddedLabel('Description'))
    description!: Markup

  @Prop(TypeMarkup(), getEmbeddedLabel('Justification'))
    justification?: Markup

  @Prop(TypeAccountUuid(), getEmbeddedLabel('Requester'))
  @Index(IndexKind.Indexed)
    requester!: AccountUuid

  @Prop(TypeAccountUuid(), getEmbeddedLabel('On behalf of'))
    onBehalfOf?: AccountUuid

  @Prop(TypeAccountUuid(), getEmbeddedLabel('Assignee'))
    assignee?: AccountUuid

  @Prop(ArrOf(TypeAccountUuid()), getEmbeddedLabel('Watchers'))
    watchers!: AccountUuid[]

  @Prop(TypeRef(imanCore.class.ApprovalChain), getEmbeddedLabel('Chain'))
    chain?: Ref<ApprovalChain>

  @Prop(TypeRef(imanCore.class.ApprovalStep), getEmbeddedLabel('Current step'))
    currentStep?: Ref<ApprovalStep>

  @Prop(TypeDate(), getEmbeddedLabel('SLA due at'))
    slaDueAt?: Timestamp

  @Prop(TypeDate(), getEmbeddedLabel('Completed at'))
    completedAt?: Timestamp
}

/**
 * An ordered approval workflow bound to a ticket type. Stored in DOMAIN_MODEL
 * as static config in Phase 1 (Phase 2 admin UI migrates to a runtime domain).
 * @public
 */
@Model(imanCore.class.ApprovalChain, core.class.Doc, DOMAIN_MODEL)
export class TApprovalChain extends TDoc implements ApprovalChain {
  @Prop(TypeString(), getEmbeddedLabel('Name'))
    name!: string

  @Prop(TypeString(), getEmbeddedLabel('Ticket type'))
  @Index(IndexKind.Indexed)
    ticketType!: string

  @Prop(TypeNumber(), getEmbeddedLabel('Version'))
    version!: number

  @Prop(TypeBoolean(), getEmbeddedLabel('Active'))
  @Index(IndexKind.Indexed)
    isActive!: boolean

  @Prop(ArrOf(TypeRef(imanCore.class.ApprovalStep)), getEmbeddedLabel('Steps'))
    steps!: Ref<ApprovalStep>[]
}

/**
 * A single step within an ApprovalChain. Phase 1 supports SEQUENTIAL mode and
 * ROLE | USER approver types only.
 * @public
 */
@Model(imanCore.class.ApprovalStep, core.class.Doc, DOMAIN_MODEL)
export class TApprovalStep extends TDoc implements ApprovalStep {
  @Prop(TypeRef(imanCore.class.ApprovalChain), getEmbeddedLabel('Chain'))
  @Index(IndexKind.Indexed)
    chain!: Ref<ApprovalChain>

  @Prop(TypeNumber(), getEmbeddedLabel('Order'))
    order!: number

  @Prop(TypeString(), getEmbeddedLabel('Mode'))
    mode!: ApprovalStepMode

  @Prop(TypeString(), getEmbeddedLabel('Approver type'))
    approverType!: ApproverType

  // Discriminated by approverType: Ref<Role> when ROLE, AccountUuid when USER.
  @Prop(TypeString(), getEmbeddedLabel('Approver ref'))
    approverRef!: Ref<Role> | AccountUuid

  @Prop(TypeNumber(), getEmbeddedLabel('Required approvals'))
    requiredApprovals!: number

  @Prop(TypeNumber(), getEmbeddedLabel('SLA hours'))
    slaHours?: number
}

/**
 * Append-only record of a decision taken against a step. Runtime data
 * (DOMAIN_IMAN), created by the approval engine.
 * @public
 */
@Model(imanCore.class.ApprovalAction, core.class.Doc, DOMAIN_IMAN)
export class TApprovalAction extends TDoc implements ApprovalAction {
  @Prop(TypeRef(imanCore.class.Ticket), getEmbeddedLabel('Ticket'))
  @Index(IndexKind.Indexed)
    ticket!: Ref<Ticket>

  @Prop(TypeRef(imanCore.class.ApprovalStep), getEmbeddedLabel('Step'))
    step?: Ref<ApprovalStep>

  @Prop(TypeAccountUuid(), getEmbeddedLabel('Approver'))
    approver!: AccountUuid

  @Prop(TypeString(), getEmbeddedLabel('Decision'))
    decision!: ApprovalDecision

  @Prop(TypeString(), getEmbeddedLabel('Comment'))
    comment?: string

  @Prop(TypeDate(), getEmbeddedLabel('Decided at'))
    decidedAt!: Timestamp
}

/**
 * Space that holds ITOps tickets and carries the role→member assignment used
 * for approver eligibility.
 * @public
 */
@Model(imanCore.class.ITOpsSpace, core.class.TypedSpace)
export class TITOpsSpace extends TTypedSpace implements ITOpsSpace {}

/**
 * targetClass mixin of the ITOpsTickets SpaceType — holds the RolesAssignment
 * (Ref<Role> → AccountUuid[]) on each ITOps space.
 * @public
 */
@Mixin(imanCore.mixin.ITOpsSpaceTypeData, imanCore.class.ITOpsSpace)
export class TITOpsSpaceTypeData extends TITOpsSpace implements RolesAssignment {
  [key: Ref<Role>]: AccountUuid[]
}

/**
 * Shared catalog entry (device models, apps, vendors). DOMAIN_MODEL config in
 * Phase 2; a runtime-managed catalog is a later-phase concern.
 * @public
 */
@Model(imanCore.class.CatalogItem, core.class.Doc, DOMAIN_MODEL)
export class TCatalogItem extends TDoc implements CatalogItem {
  @Prop(TypeString(), getEmbeddedLabel('Kind'))
  @Index(IndexKind.Indexed)
    kind!: CatalogKind

  @Prop(TypeString(), getEmbeddedLabel('Name'))
  @Index(IndexKind.FullText)
    name!: string

  @Prop(TypeString(), getEmbeddedLabel('Description'))
    description?: string

  @Prop(TypeRecord(), getEmbeddedLabel('Attributes'))
    attrs!: CatalogAttrs

  @Prop(TypeBoolean(), getEmbeddedLabel('Active'))
  @Index(IndexKind.Indexed)
    active!: boolean
}
