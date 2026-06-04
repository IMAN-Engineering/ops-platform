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

import core, {
  type AccountUuid,
  type DocumentUpdate,
  type Ref,
  type Role,
  type RolesAssignment,
  type SpaceType,
  type Tx,
  type TxCreateDoc,
  type TxUpdateDoc,
  type TypedSpace
} from '@hcengineering/core'
import imanCore, { type ApprovalAction, type Ticket } from '@hcengineering/iman-core'
import { type Resources } from '@hcengineering/platform'
import { type TriggerControl } from '@hcengineering/server-core'

import { processAction, routeOnSubmit } from './engine'

export * from './engine'

/**
 * Resolve the member accounts of a role on the ticket's space, via the space
 * type's targetClass RolesAssignment mixin (same mechanism as spacePermissions).
 */
async function resolveRoleMembers (
  control: TriggerControl,
  ticket: Ticket,
  roleRef: Ref<Role>
): Promise<AccountUuid[]> {
  const space = (
    await control.findAll(control.ctx, core.class.TypedSpace, { _id: ticket.space as Ref<TypedSpace> })
  )[0]
  if (space === undefined) return []
  const spaceType = control.modelDb.findAllSync<SpaceType>(core.class.SpaceType, { _id: space.type })[0]
  if (spaceType === undefined) return []
  const asMixin = control.hierarchy.as(space, spaceType.targetClass) as unknown as RolesAssignment
  return asMixin[roleRef] ?? []
}

/**
 * DRAFT → SUBMITTED: resolve the active chain for the ticket type and point the
 * ticket at the first step (or REJECT if no chain matches).
 * @public
 */
export async function OnTicketSubmit (txes: Tx[], control: TriggerControl): Promise<Tx[]> {
  const result: Tx[] = []
  for (const tx of txes) {
    if (tx._class !== core.class.TxUpdateDoc) continue
    const utx = tx as TxUpdateDoc<Ticket>
    if (!control.hierarchy.isDerived(utx.objectClass, imanCore.class.Ticket)) continue
    if ((utx.operations as DocumentUpdate<Ticket>).status !== 'SUBMITTED') continue

    const ticket = (await control.findAll(control.ctx, imanCore.class.Ticket, { _id: utx.objectId }))[0]
    if (ticket === undefined) continue

    const chains = control.modelDb.findAllSync(imanCore.class.ApprovalChain, {
      ticketType: ticket.type,
      isActive: true
    })
    const steps =
      chains.length > 0 ? control.modelDb.findAllSync(imanCore.class.ApprovalStep, { chain: chains[0]._id }) : []

    const routing = routeOnSubmit(chains, steps)
    result.push(
      control.txFactory.createTxUpdateDoc(
        imanCore.class.Ticket,
        ticket.space,
        ticket._id,
        routing.ticket as DocumentUpdate<Ticket>
      )
    )
    if (routing.rejectionComment !== undefined) {
      result.push(
        control.txFactory.createTxCreateDoc(imanCore.class.ApprovalAction, ticket.space, {
          ticket: ticket._id,
          approver: ticket.requester,
          decision: 'REJECTED',
          comment: routing.rejectionComment,
          decidedAt: utx.modifiedOn
        })
      )
    }
  }
  return result
}

/**
 * ApprovalAction created against the ticket's current step: enforce approver
 * eligibility, then advance the chain, complete, or reject.
 * @public
 */
export async function OnApprovalAction (txes: Tx[], control: TriggerControl): Promise<Tx[]> {
  const result: Tx[] = []
  for (const tx of txes) {
    if (tx._class !== core.class.TxCreateDoc) continue
    const ctx = tx as TxCreateDoc<ApprovalAction>
    if (!control.hierarchy.isDerived(ctx.objectClass, imanCore.class.ApprovalAction)) continue

    const action = ctx.attributes
    const ticket = (await control.findAll(control.ctx, imanCore.class.Ticket, { _id: action.ticket }))[0]
    if (ticket === undefined || ticket.currentStep === undefined) continue

    const currentStep = control.modelDb.findAllSync(imanCore.class.ApprovalStep, { _id: ticket.currentStep })[0]
    if (currentStep === undefined) continue
    const chainSteps = control.modelDb.findAllSync(imanCore.class.ApprovalStep, { chain: currentStep.chain })

    const roleMembers =
      currentStep.approverType === 'ROLE'
        ? await resolveRoleMembers(control, ticket, currentStep.approverRef as Ref<Role>)
        : []

    const outcome = processAction(
      action.decision,
      action.approver,
      action.step,
      currentStep,
      chainSteps,
      roleMembers,
      ctx.modifiedOn
    )

    switch (outcome.kind) {
      case 'ignored':
        break
      case 'ineligible':
      case 'invalid':
        // Triggers run post-apply: reject the mutation by compensating — remove
        // the just-created action so it does not advance the chain.
        result.push(control.txFactory.createTxRemoveDoc(ctx.objectClass, ctx.objectSpace, ctx.objectId))
        break
      case 'advance':
      case 'approved':
      case 'rejected':
        result.push(
          control.txFactory.createTxUpdateDoc(
            imanCore.class.Ticket,
            ticket.space,
            ticket._id,
            outcome.ticket as DocumentUpdate<Ticket>
          )
        )
        break
    }
  }
  return result
}

export default async (): Promise<Resources> => ({
  trigger: {
    OnTicketSubmit,
    OnApprovalAction
  }
})
