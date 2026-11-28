import 'package:flutter/material.dart';

enum WebsiteReadinessStatus { configured, missing, review }

class WebsiteReadinessItem {
  const WebsiteReadinessItem({
    required this.title,
    required this.detail,
    required this.status,
  });

  final String title;
  final String detail;
  final WebsiteReadinessStatus status;
}

class WebsiteReadinessReport {
  const WebsiteReadinessReport(this.items);

  final List<WebsiteReadinessItem> items;

  int get configuredCount => items
      .where((item) => item.status == WebsiteReadinessStatus.configured)
      .length;

  int get missingCount => items
      .where((item) => item.status == WebsiteReadinessStatus.missing)
      .length;

  int get reviewCount => items
      .where((item) => item.status == WebsiteReadinessStatus.review)
      .length;
}

/// Checks whether launch-relevant tenant fields are populated.
///
/// This is deliberately a configuration-presence check, not an assertion that
/// temple facts, timings, contact details, event dates or media rights are
/// accurate or approved.
WebsiteReadinessReport analyzeWebsiteReadiness(
  Map<String, dynamic> config,
) {
  final header = _readinessMap(config['header']);
  final hero = _readinessMap(config['hero']);
  final about = _readinessMap(config['about']);
  final directory = _readinessMap(config['templeDirectory']);
  final events = _readinessMap(config['events']);
  final gallery = _readinessMap(config['gallery']);
  final seva = _readinessMap(config['seva']);
  final contact = _readinessMap(config['contact']);

  final quickInfo = _readinessItems(config['quickInfo']);
  final eventItems = _readinessItems(events['items']);
  final galleryItems = _readinessItems(gallery['items']);
  final sevaItems = _readinessItems(seva['items']);

  final hasHindi = (header['languages'] is List)
      ? (header['languages'] as List).any(
          (value) => const {'हिन्दी', 'हिंदी', 'Hindi', 'hi'}.contains(value),
        )
      : false;
  final timingCount = quickInfo
      .where((item) =>
          item['type'] == 'timings' &&
          _hasText(item['title']) &&
          _hasText(item['value']))
      .length;
  final publishedEventCount = eventItems
      .where((item) => _hasText(item['id']) && _hasText(item['title']))
      .length;
  final publishedGalleryCount = galleryItems
      .where((item) => _hasText(item['id']) && _isHttps(item['imageUrl']))
      .length;
  final publishedSevaCount = sevaItems
      .where((item) => _hasText(item['id']) && _hasText(item['label']))
      .length;
  final missingAltCount = galleryItems
      .where((item) =>
          _isHttps(item['imageUrl']) &&
          !_hasText(item['alt']) &&
          !_hasText(item['title']))
      .length;
  final contactMethods = ['phone', 'whatsapp', 'email']
      .where((key) => _hasText(contact[key]))
      .length;

  final items = <WebsiteReadinessItem>[
    WebsiteReadinessItem(
      title: 'Temple name',
      detail: _hasText(hero['title'])
          ? 'A public hero title is configured.'
          : 'Add the approved temple name before publishing.',
      status: _hasText(hero['title'])
          ? WebsiteReadinessStatus.configured
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Hero photograph',
      detail: _isHttps(hero['imageUrl'])
          ? 'An HTTPS image URL is configured; confirm it is an approved temple photograph.'
          : 'Upload an approved temple photograph using an HTTPS media URL.',
      status: _isHttps(hero['imageUrl'])
          ? WebsiteReadinessStatus.review
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Temple introduction',
      detail: _hasText(about['title']) && _hasText(about['body'])
          ? 'Introduction fields are populated; verify all historical and religious facts with the temple administrator.'
          : 'Add an introduction title and tenant-approved description.',
      status: _hasText(about['title']) && _hasText(about['body'])
          ? WebsiteReadinessStatus.review
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Darshan timings',
      detail: timingCount > 0
          ? '$timingCount timing card(s) configured; confirm exact hours, exceptions and holiday changes.'
          : 'No timings card is configured. Add only timings confirmed by the temple.',
      status: timingCount > 0
          ? WebsiteReadinessStatus.review
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Events',
      detail: events['enabled'] == false
          ? 'The events section is disabled; confirm that this is intentional.'
          : publishedEventCount > 0
              ? '$publishedEventCount event(s) configured; verify dates, names and publication status.'
              : 'The events section is enabled but has no titled event cards.',
      status: events['enabled'] == false || publishedEventCount > 0
          ? WebsiteReadinessStatus.review
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Gallery',
      detail: gallery['enabled'] == false
          ? 'The gallery is disabled; confirm that this is intentional.'
          : publishedGalleryCount > 0
              ? '$publishedGalleryCount image(s) configured; confirm image approval and captions.'
              : 'The gallery is enabled but has no valid HTTPS image URLs.',
      status: gallery['enabled'] == false || publishedGalleryCount > 0
          ? WebsiteReadinessStatus.review
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Gallery alternative text',
      detail: galleryItems.isEmpty
          ? 'Add gallery photographs and descriptive alternative text.'
          : missingAltCount == 0
              ? 'Every configured gallery image has alternative text.'
              : '$missingAltCount gallery image(s) need descriptive alternative text.',
      status: publishedGalleryCount > 0 && missingAltCount == 0
          ? WebsiteReadinessStatus.configured
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Seva opportunities',
      detail: seva['enabled'] == false
          ? 'The seva section is disabled; confirm that this is intentional.'
          : publishedSevaCount > 0
              ? '$publishedSevaCount seva item(s) configured; confirm each is currently offered by the temple.'
              : 'The seva section is enabled but has no titled opportunities.',
      status: seva['enabled'] == false || publishedSevaCount > 0
          ? WebsiteReadinessStatus.review
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Public contact',
      detail: _hasText(contact['address']) && contactMethods > 0
          ? 'Address and $contactMethods contact method(s) are configured; verify ownership and accuracy.'
          : 'Add the verified temple address and at least one public phone, WhatsApp or email contact.',
      status: _hasText(contact['address']) && contactMethods > 0
          ? WebsiteReadinessStatus.review
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Map link',
      detail: _isHttps(contact['mapUrl'])
          ? 'An HTTPS map link is configured; verify that it points to the correct temple entrance.'
          : _hasText(contact['mapUrl'])
              ? 'The map URL is not a valid HTTPS link; replace it with a verified map location.'
              : 'No map link is configured. Add one if a verified map location is available.',
      status: _isHttps(contact['mapUrl'])
          ? WebsiteReadinessStatus.review
          : _hasText(contact['mapUrl'])
              ? WebsiteReadinessStatus.missing
              : WebsiteReadinessStatus.review,
    ),
    WebsiteReadinessItem(
      title: 'Hindi language',
      detail: hasHindi
          ? 'Hindi is enabled as the public fallback language.'
          : 'Enable Hindi so the temple website has its required fallback language.',
      status: hasHindi
          ? WebsiteReadinessStatus.configured
          : WebsiteReadinessStatus.missing,
    ),
    WebsiteReadinessItem(
      title: 'Temple directory',
      detail: directory['enabled'] == true
          ? 'The public temple directory is enabled.'
          : 'The temple directory is disabled; confirm that this is intentional.',
      status: directory['enabled'] == true
          ? WebsiteReadinessStatus.configured
          : WebsiteReadinessStatus.review,
    ),
  ];

  return WebsiteReadinessReport(List.unmodifiable(items));
}

class WebsiteLaunchReadinessSection extends StatelessWidget {
  const WebsiteLaunchReadinessSection({
    required this.config,
    super.key,
  });

  final Map<String, dynamic> config;

  @override
  Widget build(BuildContext context) {
    final report = analyzeWebsiteReadiness(config);
    final theme = Theme.of(context);
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      child: ExpansionTile(
        key: const PageStorageKey<String>('Website content readiness'),
        initiallyExpanded: false,
        title: const Text(
          'Website content readiness',
          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        subtitle: Text(
          '${report.configuredCount} configured · '
          '${report.missingCount} incomplete · '
          '${report.reviewCount} to review',
        ),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [
          Align(
            alignment: Alignment.centerLeft,
            child: Text(
              'This checks field presence only. It does not verify temple facts, '
              'timings, contact ownership, event dates, photo permissions, '
              'domain verification or production deployment.',
              style: theme.textTheme.bodySmall,
            ),
          ),
          const SizedBox(height: 8),
          for (final item in report.items)
            ListTile(
              contentPadding: EdgeInsets.zero,
              dense: true,
              leading: Icon(
                _statusIcon(item.status),
                color: _statusColor(theme.colorScheme, item.status),
              ),
              title: Text(item.title),
              subtitle: Text(item.detail),
              trailing: Text(
                _statusLabel(item.status),
                style: theme.textTheme.labelSmall?.copyWith(
                  color: _statusColor(theme.colorScheme, item.status),
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

Map<String, dynamic> _readinessMap(Object? value) {
  if (value is! Map) return const {};
  return value.map((key, value) => MapEntry(key.toString(), value));
}

List<Map<String, dynamic>> _readinessItems(Object? value) {
  if (value is! List) return const [];
  return value
      .whereType<Map>()
      .map((item) => _readinessMap(item))
      .toList();
}

bool _hasText(Object? value) =>
    value is String && value.trim().isNotEmpty;

bool _isHttps(Object? value) {
  if (!_hasText(value)) return false;
  final uri = Uri.tryParse((value as String).trim());
  return uri != null && uri.scheme == 'https' && uri.host.isNotEmpty;
}

IconData _statusIcon(WebsiteReadinessStatus status) => switch (status) {
      WebsiteReadinessStatus.configured => Icons.check_circle_outline,
      WebsiteReadinessStatus.missing => Icons.error_outline,
      WebsiteReadinessStatus.review => Icons.fact_check_outlined,
    };

String _statusLabel(WebsiteReadinessStatus status) => switch (status) {
      WebsiteReadinessStatus.configured => 'Configured',
      WebsiteReadinessStatus.missing => 'Incomplete',
      WebsiteReadinessStatus.review => 'Review',
    };

Color _statusColor(ColorScheme colors, WebsiteReadinessStatus status) =>
    switch (status) {
      WebsiteReadinessStatus.configured => colors.primary,
      WebsiteReadinessStatus.missing => colors.error,
      WebsiteReadinessStatus.review => colors.secondary,
    };
