import { hrefTo } from '@/app/router';
import { ButtonLink } from '@/ui/Button';
import { Actions, Reading } from './Reading';
import { SiteFrame } from './SiteFrame';

export function UnknownPage() {
  return (
    <SiteFrame>
      <Reading
        title="There is no page at this address"
        lead="The link may be incomplete. Your projects are not affected."
      >
        <Actions>
          <ButtonLink variant="primary" href={hrefTo({ page: 'projects' })}>
            Go to projects
          </ButtonLink>
          <ButtonLink href={hrefTo({ page: 'home' })}>FeedLens home</ButtonLink>
        </Actions>
      </Reading>
    </SiteFrame>
  );
}
