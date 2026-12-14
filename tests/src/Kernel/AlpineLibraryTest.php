<?php

declare(strict_types=1);

namespace Drupal\Tests\neo\Kernel;

use Drupal\Core\Asset\AttachedAssets;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Group;

/**
 * Alpine's Collapse plugin loads before Alpine, however it is attached.
 *
 * The plugin registers on the event Alpine fires as it starts. Loaded second,
 * it never registers and `x-collapse` does nothing.
 */
#[Group('neo')]
class AlpineLibraryTest extends KernelTestBase {

  /**
   * {@inheritdoc}
   */
  protected static $modules = ['system', 'neo'];

  /**
   * The plugin comes first in the scripts of the page.
   */
  #[DataProvider('attachments')]
  public function testCollapseLoadsBeforeAlpine(array $libraries): void {
    $assets = (new AttachedAssets())->setLibraries($libraries);
    [$header, $footer] = $this->container->get('asset.resolver')
      ->getJsAssets($assets, FALSE);
    $files = array_map('basename', array_keys($header + $footer));
    $alpine = array_values(array_filter(
      $files,
      static fn (string $file): bool => str_starts_with($file, 'alpinejs'),
    ));
    $this->assertSame(
      ['alpinejs.collapse.min.js', 'alpinejs.min.js'],
      $alpine,
    );
  }

  /**
   * The ways components attach Alpine.
   */
  public static function attachments(): array {
    return [
      'Alpine' => [['neo/library.alpine']],
      'Collapse' => [['neo/library.alpine.collapse']],
      'both' => [['neo/library.alpine', 'neo/library.alpine.collapse']],
    ];
  }

}
