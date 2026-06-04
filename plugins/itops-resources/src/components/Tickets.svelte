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
  import { getCurrentAccount, SortingOrder } from '@hcengineering/core'
  import { createQuery } from '@hcengineering/presentation'
  import { getEmbeddedLabel } from '@hcengineering/platform'
  import { Button, Header, Label, Scroller, showPopup } from '@hcengineering/ui'
  import { DocNavLink } from '@hcengineering/view-resources'
  import imanCore, { type ITOpsSpace, type Ticket } from '@hcengineering/iman-core'

  import { canApproveStep, getStep, myRolesOnSpace } from '../eligibility'
  import NewDeviceTicket from './NewDeviceTicket.svelte'

  const me = getCurrentAccount().uuid

  const myReqQuery = createQuery()
  const reviewQuery = createQuery()
  const spaceQuery = createQuery()

  let myRequests: Ticket[] = []
  let inReview: Ticket[] = []
  let spaces: ITOpsSpace[] = []

  $: myReqQuery.query(
    imanCore.class.Ticket,
    { requester: me },
    (r) => {
      myRequests = r
    },
    { sort: { modifiedOn: SortingOrder.Descending } }
  )
  $: reviewQuery.query(
    imanCore.class.Ticket,
    { status: 'IN_REVIEW' },
    (r) => {
      inReview = r
    },
    { sort: { modifiedOn: SortingOrder.Descending } }
  )
  $: spaceQuery.query(imanCore.class.ITOpsSpace, {}, (r) => {
    spaces = r
  })

  // "Pending my action": in-review tickets whose current step I'm eligible for.
  $: pending = inReview.filter((t) => {
    const space = spaces.find((s) => s._id === t.space)
    if (space === undefined) return false
    return canApproveStep(getStep(t.currentStep), me, myRolesOnSpace(space, me))
  })

  function newRequest (): void {
    showPopup(NewDeviceTicket, {}, 'top')
  }

  function ago (ts: number): string {
    const mins = Math.floor((Date.now() - ts) / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h`
    return `${Math.floor(hrs / 24)}d`
  }
</script>

<Header adaptive={'disabled'}>
  <span class="title"><Label label={getEmbeddedLabel('Tickets')} /></span>
  <svelte:fragment slot="actions">
    <Button label={getEmbeddedLabel('+ Request')} kind={'primary'} on:click={newRequest} />
  </svelte:fragment>
</Header>

<Scroller>
  <section>
    <div class="section-title"><Label label={getEmbeddedLabel('Pending my action')} /></div>
    {#if pending.length === 0}
      <div class="empty"><Label label={getEmbeddedLabel('No tickets need your attention')} /></div>
    {:else}
      {#each pending as t (t._id)}
        <div class="ticket-row">
          <DocNavLink object={t}><span class="key">{t.key}</span></DocNavLink>
          <span class="grow">{t.title}</span>
          <span class="muted">{t.type}</span>
          <span class="muted">{t.priority}</span>
          <span class="muted">{t.requester}</span>
          <span class="muted">{ago(t.modifiedOn)}</span>
        </div>
      {/each}
    {/if}
  </section>

  <section>
    <div class="section-title"><Label label={getEmbeddedLabel('My requests')} /></div>
    {#if myRequests.length === 0}
      <div class="empty">
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <span class="link" on:click={newRequest}><Label label={getEmbeddedLabel('Request a device')} /></span>
      </div>
    {:else}
      {#each myRequests as t (t._id)}
        <div class="ticket-row">
          <DocNavLink object={t}><span class="key">{t.key}</span></DocNavLink>
          <span class="grow">{t.title}</span>
          <span class="muted">{t.type}</span>
          <span class="muted">{t.priority}</span>
          <span class="muted">{t.status}</span>
          <span class="muted">{ago(t.modifiedOn)}</span>
        </div>
      {/each}
    {/if}
  </section>
</Scroller>

<style lang="scss">
  .title {
    font-weight: 600;
  }
  section {
    padding: 1rem 2rem;
  }
  .section-title {
    font-weight: 600;
    margin-bottom: 0.5rem;
    color: var(--theme-content-color);
  }
  .ticket-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--theme-divider-color);
  }
  .key {
    font-weight: 500;
  }
  .grow {
    flex-grow: 1;
  }
  .muted {
    color: var(--theme-darker-color);
    font-size: 0.8125rem;
  }
  .empty {
    color: var(--theme-darker-color);
    padding: 0.5rem 0;
  }
  .link {
    cursor: pointer;
    color: var(--theme-link-color);
  }
</style>
