import 'package:flutter/material.dart';

/// Tenant-scoped authoring UI for the optional localized website content map.
///
/// The editor only exposes locales enabled in the tenant's website header.
/// Translation values are stored by stable section/item identifiers; base
/// content remains untouched and can be used as the public-site fallback.
class LocalizedWebsiteContentEditor extends StatefulWidget {
  const LocalizedWebsiteContentEditor({
    required this.enabledLocales,
    required this.initialContent,
    required this.navItems,
    required this.events,
    required this.gallery,
    required this.seva,
    required this.team,
    required this.onChanged,
    super.key,
  });

  final List<String> enabledLocales;
  final Map<String, dynamic> initialContent;
  final List<Map<String, dynamic>> navItems;
  final List<Map<String, dynamic>> events;
  final List<Map<String, dynamic>> gallery;
  final List<Map<String, dynamic>> seva;
  final List<Map<String, dynamic>> team;
  final ValueChanged<Map<String, dynamic>> onChanged;

  @override
  State<LocalizedWebsiteContentEditor> createState() =>
      _LocalizedWebsiteContentEditorState();
}

class _LocalizedWebsiteContentEditorState
    extends State<LocalizedWebsiteContentEditor> {
  static const _localeLabels = <String, String>{
    'hi': 'हिन्दी',
    'mr': 'मराठी',
    'en': 'English',
    'gu': 'ગુજરાતી',
  };

  late Map<String, dynamic> _content;
  late String _selectedLocale;

  List<String> get _locales {
    final configured = widget.enabledLocales
        .where(_localeLabels.containsKey)
        .toSet()
        .toList();
    return configured.isEmpty ? const ['hi'] : configured;
  }

  @override
  void initState() {
    super.initState();
    _content = _deepCopy(widget.initialContent) as Map<String, dynamic>;
    _selectedLocale = _locales.first;
  }

  @override
  void didUpdateWidget(covariant LocalizedWebsiteContentEditor oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!_locales.contains(_selectedLocale)) {
      _selectedLocale = _locales.first;
    }
  }

  Map<String, dynamic> _localeContent() =>
      _asMap(_content[_selectedLocale]);

  String _readValue({
    required String section,
    required String field,
    String? itemKey,
  }) {
    final sectionContent = _asMap(_localeContent()[section]);
    if (section == 'header' && itemKey != null) {
      return _asMap(sectionContent['navItems'])[itemKey]?.toString() ?? '';
    }
    if (itemKey != null) {
      final items = _asMap(sectionContent['items']);
      return _asMap(items[itemKey])[field]?.toString() ?? '';
    }
    return sectionContent[field]?.toString() ?? '';
  }

  void _writeValue({
    required String section,
    required String field,
    required String value,
    String? itemKey,
  }) {
    final next = updateLocalizedWebsiteContent(
      content: _content,
      locale: _selectedLocale,
      section: section,
      field: field,
      value: value,
      itemKey: itemKey,
    );
    setState(() => _content = next);
    widget.onChanged(_deepCopy(next) as Map<String, dynamic>);
  }

  Widget _field({
    required String section,
    required String field,
    required String label,
    String? itemKey,
    int maxLines = 1,
  }) {
    final key = 'localized.$_selectedLocale.$section.$field'
        '${itemKey == null ? '' : '.$itemKey'}';
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        key: ValueKey<String>(key),
        initialValue: _readValue(
          section: section,
          field: field,
          itemKey: itemKey,
        ),
        maxLines: maxLines,
        decoration: InputDecoration(
          labelText: label,
          alignLabelWithHint: maxLines > 1,
          border: const OutlineInputBorder(),
        ),
        onChanged: (value) => _writeValue(
          section: section,
          field: field,
          value: value,
          itemKey: itemKey,
        ),
      ),
    );
  }

  Widget _sectionTitle(String title) => Padding(
        padding: const EdgeInsets.only(top: 16, bottom: 10),
        child: Align(
          alignment: Alignment.centerLeft,
          child: Text(
            title,
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
        ),
      );

  List<Map<String, dynamic>> _itemsWithIds(
    List<Map<String, dynamic>> items,
  ) {
    return items
        .where((item) => (item['id']?.toString().trim() ?? '').isNotEmpty)
        .toList();
  }

  Widget _itemOverrides({
    required String section,
    required String title,
    required List<Map<String, dynamic>> items,
    required List<String> fields,
  }) {
    final validItems = _itemsWithIds(items);
    if (validItems.isEmpty) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _sectionTitle(title),
        for (final item in validItems)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ExpansionTile(
              key: PageStorageKey<String>(
                'localized.$_selectedLocale.$section.${item['id']}',
              ),
              title: Text(
                item['title']?.toString() ??
                    item['label']?.toString() ??
                    item['name']?.toString() ??
                    item['id'].toString(),
              ),
              subtitle: Text(
                'Stable item ID: ${item['id']}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              childrenPadding: const EdgeInsets.fromLTRB(16, 4, 16, 12),
              children: [
                for (final field in fields)
                  _field(
                    section: section,
                    field: field,
                    label: _itemFieldLabel(field),
                    itemKey: item['id'].toString(),
                    maxLines: field == 'description' ? 3 : 1,
                  ),
              ],
            ),
          ),
      ],
    );
  }

  String _itemFieldLabel(String field) {
    switch (field) {
      case 'badge':
        return 'Badge';
      case 'title':
        return 'Title';
      case 'dateLabel':
        return 'Date label';
      case 'description':
        return 'Description';
      case 'ctaLabel':
        return 'Button label';
      case 'alt':
        return 'Image alternative text';
      case 'label':
        return 'Seva label';
      case 'name':
        return 'Member name';
      case 'role':
        return 'Role';
      case 'bio':
        return 'Biography';
      case 'imageAlt':
        return 'Image alternative text';
      case 'subtitle':
        return 'Subtitle';
      default:
        return field;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Website translations / वेबसाइट अनुवाद',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            const Text(
              'Choose an enabled language and add reviewed content. The original tenant '
              'content remains unchanged. Temple facts and event details are '
              'never translated automatically; verify every translation before publishing.',
            ),
            const SizedBox(height: 14),
            DropdownButtonFormField<String>(
              key: ValueKey<String>('localized.locale.$_selectedLocale'),
              initialValue: _selectedLocale,
              decoration: const InputDecoration(
                labelText: 'Editing language',
                border: OutlineInputBorder(),
              ),
              items: [
                for (final locale in _locales)
                  DropdownMenuItem<String>(
                    value: locale,
                    child: Text(_localeLabels[locale]!),
                  ),
              ],
              onChanged: (locale) {
                if (locale != null) setState(() => _selectedLocale = locale);
              },
            ),
            _sectionTitle('Hero / मुख्य भाग'),
            _field(section: 'hero', field: 'eyebrow', label: 'Eyebrow'),
            _field(section: 'hero', field: 'title', label: 'Hero title'),
            _field(section: 'hero', field: 'subtitle', label: 'Hero subtitle'),
            _field(
              section: 'hero',
              field: 'description',
              label: 'Hero description',
              maxLines: 3,
            ),
            _field(
              section: 'hero',
              field: 'ctaLabel',
              label: 'Hero button label',
            ),
            _sectionTitle('Temple introduction / मंदिर परिचय'),
            _field(section: 'about', field: 'title', label: 'About title'),
            _field(
              section: 'about',
              field: 'body',
              label: 'About description',
              maxLines: 5,
            ),
            _field(
              section: 'about',
              field: 'ctaLabel',
              label: 'About button label',
            ),
            _sectionTitle('Temple directory / मंदिर खोजें'),
            _field(
              section: 'templeDirectory',
              field: 'title',
              label: 'Directory title',
            ),
            _field(
              section: 'templeDirectory',
              field: 'subtitle',
              label: 'Directory subtitle',
              maxLines: 2,
            ),
            if (widget.navItems.isNotEmpty) ...[
              _sectionTitle('Navigation labels / नेविगेशन'),
              for (final item in widget.navItems)
                if ((item['target']?.toString().trim() ?? '').isNotEmpty)
                  _field(
                    section: 'header',
                    field: 'navItems',
                    label:
                        'Navigation: ${item['label'] ?? item['target']}',
                    itemKey: item['target'].toString(),
                  ),
            ],
            _sectionTitle('Section headings / अनुभाग शीर्षक'),
            _field(
              section: 'events',
              field: 'title',
              label: 'Events section title',
            ),
            _field(
              section: 'gallery',
              field: 'title',
              label: 'Gallery section title',
            ),
            _field(
              section: 'seva',
              field: 'title',
              label: 'Seva section title',
            ),
            _field(
              section: 'team',
              field: 'title',
              label: 'Public team section title',
            ),
            _field(
              section: 'footer',
              field: 'tagline',
              label: 'Footer tagline',
              maxLines: 2,
            ),
            _itemOverrides(
              section: 'events',
              title: 'Event translations / कार्यक्रम',
              items: widget.events,
              fields: const [
                'badge',
                'title',
                'dateLabel',
                'description',
                'ctaLabel',
              ],
            ),
            _itemOverrides(
              section: 'gallery',
              title: 'Gallery translations / गैलरी',
              items: widget.gallery,
              fields: const ['title', 'alt'],
            ),
            _itemOverrides(
              section: 'seva',
              title: 'Seva translations / सेवा',
              items: widget.seva,
              fields: const ['label', 'subtitle'],
            ),
            _itemOverrides(
              section: 'team',
              title: 'Public team translations / सार्वजनिक टीम',
              items: widget.team,
              fields: const ['name', 'role', 'bio', 'imageAlt'],
            ),
          ],
        ),
      ),
    );
  }
}

/// Returns a deep-copied localized-content map with one authored value
/// updated. Item overrides use their stable IDs; navigation labels use targets.
Map<String, dynamic> updateLocalizedWebsiteContent({
  required Map<String, dynamic> content,
  required String locale,
  required String section,
  required String field,
  required String value,
  String? itemKey,
}) {
  final next = _deepCopy(content) as Map<String, dynamic>;
  final localeContent = _asMap(next[locale]);
  final sectionContent = _asMap(localeContent[section]);

  if (section == 'header' && itemKey != null) {
    final navItems = _asMap(sectionContent['navItems']);
    navItems[itemKey] = value;
    sectionContent['navItems'] = navItems;
  } else if (itemKey != null) {
    final items = _asMap(sectionContent['items']);
    final item = _asMap(items[itemKey]);
    item[field] = value;
    items[itemKey] = item;
    sectionContent['items'] = items;
  } else {
    sectionContent[field] = value;
  }

  localeContent[section] = sectionContent;
  next[locale] = localeContent;
  return next;
}

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map) return Map<String, dynamic>.from(value);
  return <String, dynamic>{};
}

dynamic _deepCopy(dynamic value) {
  if (value is Map) {
    return <String, dynamic>{
      for (final entry in value.entries)
        entry.key.toString(): _deepCopy(entry.value),
    };
  }
  if (value is List) return value.map(_deepCopy).toList();
  return value;
}
