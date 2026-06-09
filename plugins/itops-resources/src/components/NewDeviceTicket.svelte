<!--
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
-->
<script lang="ts">
  import { createEventDispatcher } from 'svelte'
  import { type AttachedData, generateId, getCurrentAccount, type Markup, type Ref } from '@hcengineering/core'
  import { Card, getClient } from '@hcengineering/presentation'
  import { type Asset, getEmbeddedLabel } from '@hcengineering/platform'
  import { EmptyMarkup } from '@hcengineering/text'
  import { StyledTextBox } from '@hcengineering/text-editor-resources'
  import { Button, EditBox, eventToHTMLElement, SelectPopup, showPopup } from '@hcengineering/ui'
  import { openDocFromRef, ObjectBox } from '@hcengineering/view-resources'
  import tracker from '@hcengineering/tracker'
  import imanCore, { type CatalogItem, type Ticket, type TicketPriority } from '@hcengineering/iman-core'
  import itops, { type DeviceTicket } from '@hcengineering/itops'

  const dispatch = createEventDispatcher()
  const client = getClient()
  const me = getCurrentAccount().uuid

  let model: Ref<CatalogItem> | null = null
  let title = ''
  let priority: TicketPriority = 'MEDIUM'
  let description: Markup = EmptyMarkup

  // Reuse tracker's priority icon set so the field reads as native Huly.
  const priorityIcon: Record<TicketPriority, Asset> = {
    URGENT: tracker.icon.PriorityUrgent,
    HIGH: tracker.icon.PriorityHigh,
    MEDIUM: tracker.icon.PriorityMedium,
    LOW: tracker.icon.PriorityLow
  }
  const priorities: Array<{ id: TicketPriority, label: string }> = [
    { id: 'URGENT', label: 'Urgent' },
    { id: 'HIGH', label: 'High' },
    { id: 'MEDIUM', label: 'Medium' },
    { id: 'LOW', label: 'Low' }
  ]
  $: priorityLabel = priorities.find((p) => p.id === priority)?.label ?? 'Medium'

  $: canSave = model !== null && title.trim().length > 0

  function selectPriority (ev: MouseEvent): void {
    showPopup(
      SelectPopup,
      { value: priorities.map((p) => ({ id: p.id, icon: priorityIcon[p.id], text: p.label })) },
      eventToHTMLElement(ev),
      (res) => {
        if (res != null) priority = res as TicketPriority
      }
    )
  }

  async function createTicket (): Promise<void> {
    if (model === null) return
    const space = imanCore.space.ITOps
    const _id = generateId<Ticket>()

    // `key` is intentionally omitted — the server IdentifierMiddleware fills the
    // `ITO-N` value on create (it only generates when the field is absent/null).
    const data = {
      type: 'DEVICE',
      status: 'SUBMITTED',
      priority,
      title: title.trim(),
      description,
      requester: me,
      watchers: []
    } as unknown as AttachedData<Ticket>

    await client.addCollection(
      imanCore.class.Ticket,
      space,
      space,
      imanCore.class.ITOpsSpace,
      'tickets',
      data,
      _id
    )
    await client.createMixin<Ticket, DeviceTicket>(_id, imanCore.class.Ticket, space, itops.mixin.DeviceTicket, {
      model
    })
    dispatch('close')
    await openDocFromRef(imanCore.class.Ticket, _id)
  }
</script>

<Card
  label={getEmbeddedLabel('New device request')}
  okAction={createTicket}
  {canSave}
  okLabel={getEmbeddedLabel('Submit')}
  on:close={() => dispatch('close')}
  on:changeContent
>
  <div id="ticket-title" class="m-3 clear-mins">
    <EditBox
      bind:value={title}
      placeholder={getEmbeddedLabel('Ticket title')}
      kind={'large-style'}
      autoFocus
      fullSize
    />
  </div>
  <div id="ticket-description" class="m-3 clear-mins">
    <StyledTextBox
      alwaysEdit
      showButtons={false}
      bind:content={description}
      placeholder={getEmbeddedLabel('Why do you need this device?')}
    />
  </div>

  <svelte:fragment slot="pool">
    <div id="device-editor">
      <ObjectBox
        _class={imanCore.class.CatalogItem}
        bind:value={model}
        docQuery={{ kind: 'DEVICE_MODEL', active: true }}
        label={getEmbeddedLabel('Select a device')}
        searchField={'name'}
        kind={'regular'}
        size={'large'}
        showNavigate={false}
      />
    </div>
    <div id="priority-editor">
      <Button
        icon={priorityIcon[priority]}
        label={getEmbeddedLabel(priorityLabel)}
        kind={'regular'}
        size={'large'}
        on:click={selectPriority}
      />
    </div>
  </svelte:fragment>
</Card>
