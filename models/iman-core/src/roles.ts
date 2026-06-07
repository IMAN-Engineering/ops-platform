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

import { type Builder } from '@hcengineering/model'
import core from '@hcengineering/model-core'
import { getEmbeddedLabel } from '@hcengineering/platform'
import imanCore, { IMAN_ROLES } from '@hcengineering/iman-core'

import { TITOpsSpace, TITOpsSpaceTypeData } from './types'

/**
 * Seeds the ITOpsTickets SpaceType, its descriptor and targetClass mixin, plus
 * the 6 real core.class.Role docs. No RBAC permissions are attached in Phase 1
 * (roles exist as data + membership anchors for approver eligibility).
 */
export function defineRolesAndSpaceType (builder: Builder): void {
  builder.createModel(TITOpsSpace, TITOpsSpaceTypeData)

  builder.createDoc(
    core.class.SpaceTypeDescriptor,
    core.space.Model,
    {
      name: getEmbeddedLabel('ITOps Tickets'),
      description: getEmbeddedLabel('Roles for the internal-ops ticketing platform'),
      icon: core.icon.TypeRef,
      baseClass: imanCore.class.ITOpsSpace,
      availablePermissions: []
    },
    imanCore.descriptor.ITOpsTickets
  )

  for (const role of IMAN_ROLES) {
    builder.createDoc(
      core.class.Role,
      core.space.Model,
      {
        attachedTo: imanCore.spaceType.ITOpsTickets,
        attachedToClass: core.class.SpaceType,
        collection: 'roles',
        name: role.displayName,
        permissions: []
      },
      role.ref
    )
  }

  builder.createDoc(
    core.class.SpaceType,
    core.space.Model,
    {
      name: 'ITOps Tickets',
      descriptor: imanCore.descriptor.ITOpsTickets,
      targetClass: imanCore.mixin.ITOpsSpaceTypeData,
      roles: IMAN_ROLES.length
    },
    imanCore.spaceType.ITOpsTickets
  )

  // Default space all Phase 2 tickets live in. Role members (HelpDesk, etc.)
  // are assigned post-deploy via Huly's space members UI.
  builder.createDoc(
    imanCore.class.ITOpsSpace,
    core.space.Model,
    {
      name: 'ITOps',
      description: 'Internal-ops tickets',
      private: false,
      archived: false,
      members: [],
      autoJoin: true,
      type: imanCore.spaceType.ITOpsTickets
    },
    imanCore.space.ITOps
  )
}
