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

import core, { type AccountUuid, type Ref, type Role, type RolesAssignment } from '@hcengineering/core'
import { getClient } from '@hcengineering/presentation'
import imanCore, { type ApprovalStep, type ITOpsSpace } from '@hcengineering/iman-core'

//
// Client-side mirror of the server engine's eligibility check (server-iman-core
// enforces it authoritatively; this drives which rows/buttons the user sees).
//

/** The approval step a ticket currently points at (steps live in the model). */
export function getStep (id: Ref<ApprovalStep> | undefined): ApprovalStep | undefined {
  if (id === undefined) return undefined
  return getClient().getModel().findAllSync(imanCore.class.ApprovalStep, { _id: id })[0]
}

/** Roles the given account holds on a space, via its SpaceType RolesAssignment mixin. */
export function myRolesOnSpace (space: ITOpsSpace, me: AccountUuid): Array<Ref<Role>> {
  const client = getClient()
  const model = client.getModel()
  const spaceType = model.findAllSync(core.class.SpaceType, { _id: space.type })[0]
  if (spaceType === undefined) return []
  const asMixin = client.getHierarchy().as(space, spaceType.targetClass) as unknown as RolesAssignment
  return model
    .findAllSync(core.class.Role, { attachedTo: spaceType._id })
    .filter((role) => (asMixin[role._id] ?? []).includes(me))
    .map((role) => role._id)
}

/** Whether `me` may act on `step`: direct user match, or membership of its role. */
export function canApproveStep (step: ApprovalStep | undefined, me: AccountUuid, myRoles: Array<Ref<Role>>): boolean {
  if (step === undefined) return false
  if (step.approverType === 'USER') {
    return (step.approverRef as AccountUuid) === me
  }
  return myRoles.includes(step.approverRef as Ref<Role>)
}
