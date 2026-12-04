import {
  CheckboxV2,
  FormFieldV2,
  ListItemV2,
  NavigationItemV2,
  TextareaV2,
} from '@corefoundry-labs/forge-ui';
import { Clock, Folder, Layers, Menu } from '@corefoundry-labs/forge-icons';
import styles from '../ComponentGallery.module.css';

/**
 * CoreFoundry 1.3.0 additions, rendered from the published package. Navigation is inert
 * (`href="#"`) so the host never leaves the page.
 */
export function CoreFoundry13Preview() {
  return (
    <section
      className={styles.section}
      id="corefoundry-1-3"
      aria-labelledby="corefoundry-1-3-title"
      data-testid="corefoundry-1-3"
    >
      <h2 id="corefoundry-1-3-title">CoreFoundry 1.3 adaptive components</h2>
      <article className={styles.entry} data-component-id="navigation-item-v2">
        <h3>NavigationItemV2</h3>
        <p className={styles.owner}>@corefoundry-labs/forge-ui · horizontal and vertical</p>
        <nav aria-label="Sidebar example" className={styles.previewStack}>
          <NavigationItemV2 href="#today" label="Today" icon={<Clock />} trailing="4" active />
          <NavigationItemV2 href="#inbox" label="Inbox" icon={<Folder />} />
          <NavigationItemV2
            href="#insights"
            label="Insights (not available)"
            icon={<Layers />}
            disabled
          />
        </nav>
        <nav
          aria-label="Bottom bar example"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}
        >
          <NavigationItemV2
            orientation="vertical"
            href="#today"
            label="Today"
            icon={<Clock />}
            active
          />
          <NavigationItemV2 orientation="vertical" href="#inbox" label="Inbox" icon={<Folder />} />
          <NavigationItemV2
            orientation="vertical"
            href="#projects"
            label="Projects"
            icon={<Layers />}
          />
          <NavigationItemV2 orientation="vertical" href="#more" label="More" icon={<Menu />} />
        </nav>
      </article>
      <article className={styles.entry} data-component-id="list-item-v2">
        <h3>ListItemV2</h3>
        <p className={styles.owner}>@corefoundry-labs/forge-ui · slots outside the main control</p>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          <ListItemV2
            as="li"
            title="Review integration"
            secondary="CoreFoundry"
            start={<CheckboxV2 shape="circle" aria-label="Complete Review integration" />}
            href="#task"
          />
          <ListItemV2 as="li" title="Static row" secondary="No action" />
          <ListItemV2
            as="li"
            title="Unavailable row"
            secondary="Disabled link is inert"
            href="#x"
            disabled
          />
        </ul>
      </article>
      <article className={styles.entry} data-component-id="checkbox-v2-circle">
        <h3>CheckboxV2 shape</h3>
        <p className={styles.owner}>@corefoundry-labs/forge-ui · square (default) and circle</p>
        <CheckboxV2 aria-label="Square checkbox" defaultChecked />
        <CheckboxV2 shape="circle" aria-label="Circle checkbox" defaultChecked />
      </article>
      <article className={styles.entry} data-component-id="form-field-v2">
        <h3>FormFieldV2 and TextareaV2</h3>
        <p className={styles.owner}>@corefoundry-labs/forge-ui · label, hint, error wiring</p>
        <FormFieldV2 label="Notes" hint="Shown under the field." required>
          {(field) => <TextareaV2 {...field} defaultValue="" rows={3} />}
        </FormFieldV2>
        <FormFieldV2 label="Description" error="Add a description." required>
          {(field) => <TextareaV2 {...field} size="lg" resize="none" />}
        </FormFieldV2>
      </article>
    </section>
  );
}
