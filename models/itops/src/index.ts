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

import { type Ref, SortingOrder } from '@hcengineering/core'
import { type Builder, Mixin, Prop, TypeRef } from '@hcengineering/model'
import core from '@hcengineering/model-core'
import view from '@hcengineering/model-view'
import workbench from '@hcengineering/model-workbench'
import { getEmbeddedLabel } from '@hcengineering/platform'
import imanCore, { TTicket } from '@hcengineering/model-iman-core'
import { type CatalogItem } from '@hcengineering/iman-core'
import { type DeviceTicket, itopsId } from '@hcengineering/itops'

import itops from '@hcengineering/itops-resources/src/plugin'

export { itopsId } from '@hcengineering/itops'
export { default } from '@hcengineering/itops'

/**
 * Device request mixin on iman-core.class.Ticket. Phase 2: the requested device
 * model. (accessories[] and assignedAsset are Phase 2.5.)
 * @public
 */
@Mixin(itops.mixin.DeviceTicket, imanCore.class.Ticket)
export class TDeviceTicket extends TTicket implements DeviceTicket {
  @Prop(TypeRef(imanCore.class.CatalogItem), getEmbeddedLabel('Device model'))
    model!: Ref<CatalogItem>
}

export function createModel (builder: Builder): void {
  builder.createModel(TDeviceTicket)

  // Ticket detail opens in a side panel (DocNavLink / openDoc resolve to this).
  builder.mixin(imanCore.class.Ticket, core.class.Class, view.mixin.ObjectPanel, {
    component: itops.component.TicketDetail
  })

  // List viewlet driving the inbox sections (rendered via view-resources List).
  builder.createDoc(
    view.class.Viewlet,
    core.space.Model,
    {
      attachTo: imanCore.class.Ticket,
      descriptor: view.viewlet.List,
      props: {
        baseMenuClass: imanCore.class.Ticket
      },
      viewOptions: {
        groupBy: [],
        orderBy: [['modifiedOn', SortingOrder.Descending]],
        other: []
      },
      configOptions: {
        strict: true
      },
      config: [
        {
          key: '',
          label: getEmbeddedLabel('Priority'),
          presenter: itops.component.PriorityPresenter,
          displayProps: { key: 'priority', fixed: 'left' }
        },
        {
          key: '',
          label: getEmbeddedLabel('ID'),
          presenter: itops.component.TicketPresenter,
          displayProps: { key: 'ticket', fixed: 'left' }
        },
        {
          key: 'title',
          displayProps: { key: 'title', grow: true }
        },
        {
          key: '',
          label: getEmbeddedLabel('Status'),
          presenter: itops.component.StatusPresenter,
          displayProps: { key: 'status' }
        },
        {
          key: '',
          label: getEmbeddedLabel('Requester'),
          presenter: itops.component.RequesterPresenter,
          displayProps: { key: 'requester' }
        },
        {
          key: 'modifiedOn',
          displayProps: { key: 'modifiedOn', fixed: 'right', dividerBefore: true }
        }
      ]
    },
    itops.viewlet.Tickets
  )

  builder.createDoc(
    workbench.class.Application,
    core.space.Model,
    {
      label: getEmbeddedLabel('ITOps'),
      icon: view.icon.TodoList,
      alias: itopsId,
      hidden: false,
      position: 'top',
      component: itops.component.Tickets,
      navigatorModel: {
        specials: [
          {
            id: 'tickets',
            label: getEmbeddedLabel('Tickets'),
            icon: view.icon.TodoList,
            component: itops.component.Tickets,
            position: 'top'
          }
        ],
        spaces: []
      }
    },
    itops.app.ITOps
  )
}
