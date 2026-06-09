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
  import core, { type Doc, type FindOptions, getCurrentAccount, type Ref, SortingOrder } from '@hcengineering/core'
  import { createQuery } from '@hcengineering/presentation'
  import { getEmbeddedLabel } from '@hcengineering/platform'
  import { Button, Header, Label, Scroller, Section, showPopup } from '@hcengineering/ui'
  import { List, ListSelectionProvider, type SelectDirection, ViewletsSettingButton } from '@hcengineering/view-resources'
  import view, { type Viewlet, type ViewletPreference, type ViewOptions } from '@hcengineering/view'
  import imanCore, { type ITOpsSpace, type Ticket } from '@hcengineering/iman-core'

  import { canApproveStep, getStep, myRolesOnSpace } from '../eligibility'
  import itops from '../plugin'
  import NewDeviceTicket from './NewDeviceTicket.svelte'

  const me = getCurrentAccount().uuid

  const reviewQuery = createQuery()
  const spaceQuery = createQuery()
  const preferenceQuery = createQuery()

  let inReview: Ticket[] = []
  let spaces: ITOpsSpace[] = []

  $: reviewQuery.query(imanCore.class.Ticket, { status: 'IN_REVIEW' }, (r) => {
    inReview = r
  })
  $: spaceQuery.query(imanCore.class.ITOpsSpace, {}, (r) => {
    spaces = r
  })

  // "Pending my action": in-review tickets whose current step I'm eligible for.
  // The eligibility check is client-side, so we feed the resolved ids into the
  // List as a `$in` query rather than expressing it server-side.
  $: pending = inReview.filter((t) => {
    const space = spaces.find((s) => s._id === t.space)
    if (space === undefined) return false
    return canApproveStep(getStep(t.currentStep), me, myRolesOnSpace(space, me))
  })
  $: pendingQuery = { _id: { $in: pending.map((t) => t._id) } }
  $: myQuery = { requester: me }

  const options: FindOptions<Ticket> = { sort: { modifiedOn: SortingOrder.Descending } }

  let viewlet: Viewlet | undefined
  let viewOptions: ViewOptions | undefined
  let preference: ViewletPreference | undefined
  $: preferenceQuery.query(
    view.class.ViewletPreference,
    { space: core.space.Workspace, attachedTo: itops.viewlet.Tickets },
    (r) => {
      preference = r[0]
    }
  )

  let pendingList: List
  let myList: List
  let myDocs: Ticket[] = []
  let myProvided = false
  let pendingProvided = false

  const pendingProvider = new ListSelectionProvider(
    (offset: 1 | -1 | 0, of?: Doc, dir?: SelectDirection, noScroll?: boolean) => {
      if (dir === 'vertical') pendingList?.select(offset, of, noScroll)
    }
  )
  const myProvider = new ListSelectionProvider(
    (offset: 1 | -1 | 0, of?: Doc, dir?: SelectDirection, noScroll?: boolean) => {
      if (dir === 'vertical') myList?.select(offset, of, noScroll)
    }
  )
  const pendingSelection = pendingProvider.selection
  const mySelection = myProvider.selection

  function newRequest (): void {
    showPopup(NewDeviceTicket, {}, 'top')
  }
</script>

<Header adaptive={'disabled'}>
  <span class="fs-title"><Label label={getEmbeddedLabel('Tickets')} /></span>
  <svelte:fragment slot="actions">
    <ViewletsSettingButton
      bind:viewOptions
      bind:viewlet
      bind:preference
      kind={'tertiary'}
      viewletQuery={{ _id: itops.viewlet.Tickets }}
    />
    <Button label={getEmbeddedLabel('+ Request')} kind={'primary'} on:click={newRequest} />
  </svelte:fragment>
</Header>

<Scroller>
  <Section label={getEmbeddedLabel('Pending my action')} spaceBeforeContent>
    <svelte:fragment slot="header">
      <span class="antiSection-header__counter ml-2">{pending.length}</span>
    </svelte:fragment>
    <svelte:fragment slot="content">
      {#if viewOptions !== undefined && viewlet !== undefined}
        <List
          bind:this={pendingList}
          readonly
          _class={imanCore.class.Ticket}
          {viewOptions}
          baseMenuClass={imanCore.class.Ticket}
          viewOptionsConfig={viewlet.viewOptions?.other}
          config={preference?.config ?? viewlet.config}
          configurations={undefined}
          query={pendingQuery}
          {options}
          flatHeaders
          disableHeader
          listProvider={pendingProvider}
          selectedObjectIds={$pendingSelection ?? []}
          on:row-focus={(e) => pendingProvider.updateFocus(e.detail ?? undefined)}
          on:content={(e) => {
            pendingProvided = true
            pendingProvider.update(e.detail)
          }}
        />
        {#if pendingProvided && pending.length === 0}
          <div class="flex-center content-color p-4">
            <Label label={getEmbeddedLabel('No tickets need your attention')} />
          </div>
        {/if}
      {/if}
    </svelte:fragment>
  </Section>

  <Section label={getEmbeddedLabel('My requests')} spaceBeforeContent>
    <svelte:fragment slot="header">
      <span class="antiSection-header__counter ml-2">{myDocs.length}</span>
    </svelte:fragment>
    <svelte:fragment slot="content">
      {#if viewOptions !== undefined && viewlet !== undefined}
        <List
          bind:this={myList}
          readonly
          _class={imanCore.class.Ticket}
          {viewOptions}
          baseMenuClass={imanCore.class.Ticket}
          viewOptionsConfig={viewlet.viewOptions?.other}
          config={preference?.config ?? viewlet.config}
          configurations={undefined}
          query={myQuery}
          {options}
          flatHeaders
          disableHeader
          listProvider={myProvider}
          selectedObjectIds={$mySelection ?? []}
          on:row-focus={(e) => myProvider.updateFocus(e.detail ?? undefined)}
          on:content={(e) => {
            myProvided = true
            myDocs = e.detail
            myProvider.update(e.detail)
          }}
        />
        {#if myProvided && myDocs.length === 0}
          <!-- svelte-ignore a11y-click-events-have-key-events -->
          <!-- svelte-ignore a11y-no-static-element-interactions -->
          <div class="flex-center content-color p-4 cursor-pointer" on:click={newRequest}>
            <Label label={getEmbeddedLabel('Request a device')} />
          </div>
        {/if}
      {/if}
    </svelte:fragment>
  </Section>
</Scroller>
