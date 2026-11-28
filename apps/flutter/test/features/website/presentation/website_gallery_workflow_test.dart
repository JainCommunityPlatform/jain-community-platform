import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jain_community_platform/core/api/api_client.dart';
import 'package:jain_community_platform/features/website/data/website_repository.dart';
import 'package:jain_community_platform/features/website/presentation/website_editor_page.dart';

class RecordingWebsiteRepository extends WebsiteRepository {
  RecordingWebsiteRepository(this.site)
      : super(ApiClient(baseUrl: Uri.parse('https://example.test/')));

  final Map<String, dynamic> site;
  Map<String, dynamic>? published;
  String? uploadedFilename;
  Uint8List? uploadedBytes;
  bool failUpdate = false;
  bool failNextUpload = false;
  int uploadAttempts = 0;
  String uploadUrl = 'https://cdn.example.test/gallery/uploaded.jpg';
  Completer<String>? uploadCompleter;

  @override
  Future<Map<String, dynamic>> getSite() async =>
      Map<String, dynamic>.from(site);

  @override
  Future<Map<String, dynamic>> updateSite(Map<String, dynamic> config) async {
    if (failUpdate) throw StateError('simulated save failure');
    published = Map<String, dynamic>.from(config);
    site
      ..clear()
      ..addAll(published!);
    return Map<String, dynamic>.from(config);
  }

  @override
  Future<String> uploadImage(Uint8List bytes, String filename) async {
    uploadAttempts++;
    uploadedFilename = filename;
    uploadedBytes = bytes;
    if (failNextUpload) {
      failNextUpload = false;
      throw StateError('simulated upload failure');
    }
    final pendingUpload = uploadCompleter;
    if (pendingUpload != null) return pendingUpload.future;
    return uploadUrl;
  }
}

void main() {
  testWidgets('gallery item image URL is included when website is published',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {
        'primary': '#F57C00',
        'secondary': '#8B2E1B',
        'background': '#FFF4DE',
        'surface': '#FFFDF8',
        'accent': '#E65100',
      },
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {},
      'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site);

    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
        imagePicker: () async => FilePickerResult([
          PlatformFile(
            name: 'gallery.jpg',
            size: 4,
            bytes: Uint8List.fromList([1, 2, 3, 4]),
          ),
        ]),
      ),
    ));
    await tester.pumpAndSettle();

    expect(find.text('Theme & header'), findsOneWidget);
    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(
      of: listView,
      matching: find.byType(Scrollable),
    ).first;
    await tester.scrollUntilVisible(
      find.text('मंदिर गैलरी'),
      240,
      scrollable: editorScrollable,
    );
    await tester.pumpAndSettle();

    final galleryCard = find.ancestor(
      of: find.text('मंदिर गैलरी'),
      matching: find.byType(Card),
    ).first;
    await tester.tap(find.descendant(
      of: galleryCard,
      matching: find.text('Add'),
    ));
    await tester.pumpAndSettle();

    Future<void> enterField(String label, String value) async {
      final field = find.byWidgetPredicate(
        (widget) => widget is TextField &&
            widget.decoration?.labelText == label,
      );
      expect(field, findsOneWidget, reason: 'Expected gallery field: $label');
      await tester.enterText(field, value);
    }

    await enterField('title', 'Main temple');
    await enterField('Alt text', 'Main temple entrance');
    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();
    expect(find.text('Image uploaded. Save this item, then Save & Publish Website.'), findsOneWidget);
    expect(repository.uploadedFilename, 'gallery.jpg');
    expect(repository.uploadedBytes, isNotNull);
    await tester.tap(find.text('Save').last);
    await tester.pumpAndSettle();

    await tester.tap(find.text('Save & Publish Website'));
    await tester.pumpAndSettle();

    expect(repository.published, isNotNull);
    final gallery = repository.published!['gallery'] as Map<String, dynamic>;
    final items = gallery['items'] as List<dynamic>;
    expect(items, hasLength(1));
    expect(items.single, containsPair('title', 'Main temple'));
    expect(
      items.single,
      containsPair('imageUrl', 'https://cdn.example.test/gallery/uploaded.jpg'),
    );
    expect(items.single, containsPair('alt', 'Main temple entrance'));
    expect(tester.takeException(), isNull);
  });





  testWidgets('failed publish preserves the last published website when editor is reopened',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {
        'primary': '#F57C00',
        'secondary': '#8B2E1B',
        'background': '#FFF4DE',
        'surface': '#FFFDF8',
        'accent': '#E65100',
      },
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {},
      'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site);

    Widget editor({Key? key}) => MaterialApp(
          home: WebsiteEditorPage(
            key: key,
            repository: repository,
            tenantName: 'Bade Baba Kharadi',
          ),
        );

    final heroTitle = find.byWidgetPredicate(
      (widget) => widget is TextField &&
          widget.decoration?.labelText == 'मंदिर का नाम / शीर्षक',
    );

    Future<void> openHeroSection() async {
      final heading = find.text('Hero / मुख्य भाग');
      final listView = find.byType(ListView).first;
      final editorScrollable = find.descendant(
        of: listView,
        matching: find.byType(Scrollable),
      ).first;
      await tester.scrollUntilVisible(
        heading,
        240,
        scrollable: editorScrollable,
      );
      if (!tester.any(heroTitle)) {
        await tester.tap(heading);
        await tester.pumpAndSettle();
      }
    }

    await tester.pumpWidget(editor());
    await tester.pumpAndSettle();
    await openHeroSection();
    await tester.enterText(heroTitle, 'Published title');
    await tester.tap(find.text('Save & Publish Website'));
    await tester.pumpAndSettle();

    expect(repository.site['hero'], containsPair('title', 'Published title'));
    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(
      of: listView,
      matching: find.byType(Scrollable),
    ).first;
    await tester.scrollUntilVisible(
      find.text('वेबसाइट अपडेट प्रकाशित हो गई।'),
      -240,
      scrollable: editorScrollable,
    );
    expect(find.text('वेबसाइट अपडेट प्रकाशित हो गई।'), findsOneWidget);

    repository.failUpdate = true;
    await openHeroSection();
    await tester.enterText(heroTitle, 'Unpublished edit');
    await tester.tap(find.text('Save & Publish Website'));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.text('सहेजना विफल: Bad state: simulated save failure'),
      -240,
      scrollable: editorScrollable,
    );

    expect(find.text('सहेजना विफल: Bad state: simulated save failure'), findsOneWidget);
    expect(repository.site['hero'], containsPair('title', 'Published title'));

    await tester.pumpWidget(editor(key: UniqueKey()));
    await tester.pumpAndSettle();
    await openHeroSection();

    expect(tester.widget<TextField>(heroTitle).controller!.text, 'Published title');
    expect(repository.site['hero'], isNot(containsPair('title', 'Unpublished edit')));
    expect(tester.takeException(), isNull);
  });

  testWidgets('gallery upload failure can be retried without duplicate successful uploads',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {
        'primary': '#F57C00',
        'secondary': '#8B2E1B',
        'background': '#FFF4DE',
        'surface': '#FFFDF8',
        'accent': '#E65100',
      },
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {},
      'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site)..failNextUpload = true;

    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
        imagePicker: () async => FilePickerResult([
          PlatformFile(
            name: 'gallery.jpg',
            size: 4,
            bytes: Uint8List.fromList([0xff, 0xd8, 0xff, 0xd9]),
          ),
        ]),
      ),
    ));
    await tester.pumpAndSettle();

    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(
      of: listView,
      matching: find.byType(Scrollable),
    ).first;
    await tester.scrollUntilVisible(
      find.text('मंदिर गैलरी'),
      240,
      scrollable: editorScrollable,
    );
    final galleryCard = find.ancestor(
      of: find.text('मंदिर गैलरी'),
      matching: find.byType(Card),
    ).first;
    await tester.tap(find.descendant(
      of: galleryCard,
      matching: find.text('Add'),
    ));
    await tester.pumpAndSettle();

    Future<void> enterField(String label, String value) async {
      final field = find.byWidgetPredicate(
        (widget) => widget is TextField &&
            widget.decoration?.labelText == label,
      );
      expect(field, findsOneWidget, reason: 'Expected gallery field: $label');
      await tester.enterText(field, value);
    }

    await enterField('title', 'Main temple');
    await enterField('Alt text', 'Main temple entrance');
    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();

    expect(find.text('Upload failed: Bad state: simulated upload failure'), findsOneWidget);
    expect(repository.uploadAttempts, 1);
    expect(find.text('Save this item, then Save & Publish Website.'), findsNothing);

    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();

    expect(find.text('Image uploaded. Save this item, then Save & Publish Website.'), findsOneWidget);
    expect(repository.uploadAttempts, 2);
    await tester.tap(find.text('Save').last);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Save & Publish Website'));
    await tester.pumpAndSettle();

    final gallery = repository.published!['gallery'] as Map<String, dynamic>;
    final items = gallery['items'] as List<dynamic>;
    expect(items, hasLength(1));
    expect(items.single, containsPair('imageUrl', 'https://cdn.example.test/gallery/uploaded.jpg'));
    expect(repository.uploadAttempts, 2);
    expect(tester.takeException(), isNull);
  });

  testWidgets('oversized gallery image is rejected before upload and keeps the dialog open',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {'primary': '#F57C00', 'secondary': '#8B2E1B', 'background': '#FFF4DE', 'surface': '#FFFDF8', 'accent': '#E65100'},
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {}, 'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site);
    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
        imagePicker: () async => FilePickerResult([
          PlatformFile(
            name: 'too-large.jpg',
            size: 10 * 1024 * 1024 + 1,
            bytes: Uint8List(10 * 1024 * 1024 + 1),
          ),
        ]),
      ),
    ));
    await tester.pumpAndSettle();

    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(of: listView, matching: find.byType(Scrollable)).first;
    await tester.scrollUntilVisible(find.text('मंदिर गैलरी'), 240, scrollable: editorScrollable);
    final galleryCard = find.ancestor(of: find.text('मंदिर गैलरी'), matching: find.byType(Card)).first;
    await tester.tap(find.descendant(of: galleryCard, matching: find.text('Add')));
    await tester.pumpAndSettle();

    await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'title'), 'Large image');
    await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'Alt text'), 'Oversized image');
    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();

    expect(find.text('Please choose an image smaller than 10 MB.'), findsOneWidget);
    expect(repository.uploadAttempts, 0);
    expect(find.text('Cancel'), findsOneWidget);
    expect(find.text('Save'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('unreadable gallery image is rejected and cancelling the picker does not upload',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {'primary': '#F57C00', 'secondary': '#8B2E1B', 'background': '#FFF4DE', 'surface': '#FFFDF8', 'accent': '#E65100'},
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {}, 'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    FilePickerResult? pickerResult = FilePickerResult([
      PlatformFile(name: 'unreadable.jpg', size: 12, bytes: null),
    ]);
    final repository = RecordingWebsiteRepository(site);
    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
        imagePicker: () async => pickerResult,
      ),
    ));
    await tester.pumpAndSettle();

    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(of: listView, matching: find.byType(Scrollable)).first;
    await tester.scrollUntilVisible(find.text('मंदिर गैलरी'), 240, scrollable: editorScrollable);
    final galleryCard = find.ancestor(of: find.text('मंदिर गैलरी'), matching: find.byType(Card)).first;
    await tester.tap(find.descendant(of: galleryCard, matching: find.text('Add')));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();
    expect(find.text('Could not read the selected image.'), findsOneWidget);
    expect(repository.uploadAttempts, 0);

    pickerResult = null;
    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();
    expect(find.text('Could not read the selected image.'), findsOneWidget);
    expect(repository.uploadAttempts, 0);
    expect(tester.takeException(), isNull);
  });

  testWidgets('gallery upload shows progress and disables duplicate actions until completion',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {'primary': '#F57C00', 'secondary': '#8B2E1B', 'background': '#FFF4DE', 'surface': '#FFFDF8', 'accent': '#E65100'},
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {}, 'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site)
      ..uploadCompleter = Completer<String>();
    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
        imagePicker: () async => FilePickerResult([
          PlatformFile(
            name: 'gallery.jpg',
            size: 4,
            bytes: Uint8List.fromList([0xff, 0xd8, 0xff, 0xd9]),
          ),
        ]),
      ),
    ));
    await tester.pumpAndSettle();

    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(of: listView, matching: find.byType(Scrollable)).first;
    await tester.scrollUntilVisible(find.text('मंदिर गैलरी'), 240, scrollable: editorScrollable);
    final galleryCard = find.ancestor(of: find.text('मंदिर गैलरी'), matching: find.byType(Card)).first;
    await tester.tap(find.descendant(of: galleryCard, matching: find.text('Add')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'title'), 'Main temple');
    await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'Alt text'), 'Main entrance');

    await tester.tap(find.text('Upload'));
    await tester.pump();

    expect(find.text('Uploading…'), findsOneWidget);
    expect(find.byType(LinearProgressIndicator), findsOneWidget);
    expect(repository.uploadAttempts, 1);
    final uploadButton = tester.widget<OutlinedButton>(
      find.ancestor(of: find.text('Uploading…'), matching: find.byType(OutlinedButton)),
    );
    expect(uploadButton.onPressed, isNull);
    final cancelButton = tester.widget<TextButton>(find.widgetWithText(TextButton, 'Cancel'));
    expect(cancelButton.onPressed, isNull);
    final saveButton = tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Save').last);
    expect(saveButton.onPressed, isNull);

    repository.uploadCompleter!.complete('https://cdn.example.test/gallery/progress.jpg');
    await tester.pumpAndSettle();

    expect(find.text('Image uploaded. Save this item, then Save & Publish Website.'), findsOneWidget);
    expect(repository.uploadAttempts, 1);
    expect(tester.takeException(), isNull);
  });

  testWidgets('invalid upload URL is rejected and dialog remains recoverable',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {'primary': '#F57C00', 'secondary': '#8B2E1B', 'background': '#FFF4DE', 'surface': '#FFFDF8', 'accent': '#E65100'},
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {}, 'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site)
      ..uploadUrl = 'javascript:alert(1)';
    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
        imagePicker: () async => FilePickerResult([
          PlatformFile(
            name: 'gallery.jpg',
            size: 4,
            bytes: Uint8List.fromList([0xff, 0xd8, 0xff, 0xd9]),
          ),
        ]),
      ),
    ));
    await tester.pumpAndSettle();

    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(of: listView, matching: find.byType(Scrollable)).first;
    await tester.scrollUntilVisible(find.text('मंदिर गैलरी'), 240, scrollable: editorScrollable);
    final galleryCard = find.ancestor(of: find.text('मंदिर गैलरी'), matching: find.byType(Card)).first;
    await tester.tap(find.descendant(of: galleryCard, matching: find.text('Add')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'title'), 'Main temple');
    await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'Alt text'), 'Main entrance');

    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();

    expect(find.textContaining('Upload failed: FormatException: Upload returned an invalid image URL'), findsOneWidget);
    expect(find.text('Image uploaded. Save this item, then Save & Publish Website.'), findsNothing);
    expect(find.text('Save'), findsOneWidget);
    expect(repository.uploadAttempts, 1);
    expect(tester.takeException(), isNull);
  });


  testWidgets('hero image upload rejects an unsafe URL returned by the API',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {'primary': '#F57C00', 'secondary': '#8B2E1B', 'background': '#FFF4DE', 'surface': '#FFFDF8', 'accent': '#E65100'},
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {}, 'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site)
      ..uploadUrl = 'https://user:password@cdn.example.test/hero.jpg';

    final imageBytes = base64Decode(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGP4DwQACfsD/fteaysAAAAASUVORK5CYII=',
    );
    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
        imagePicker: () async => FilePickerResult([
          PlatformFile(
            name: 'hero.png',
            size: imageBytes.length,
            bytes: imageBytes,
          ),
        ]),
      ),
    ));
    await tester.pumpAndSettle();

    final heading = find.text('Hero / मुख्य भाग');
    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(
      of: listView,
      matching: find.byType(Scrollable),
    ).first;
    await tester.scrollUntilVisible(heading, 240, scrollable: editorScrollable);
    await tester.tap(heading);
    await tester.pumpAndSettle();

    final heroField = find.byWidgetPredicate(
      (widget) => widget is TextField &&
          widget.decoration?.labelText == 'Hero image',
    );
    // The new announcement-bar field adds one row above the image field.
    // Bring the upload row into the viewport before tapping its action.
    await tester.ensureVisible(heroField);
    await tester.pumpAndSettle();
    final heroRow = find.ancestor(of: heroField, matching: find.byType(Row)).first;
    await tester.tap(find.descendant(of: heroRow, matching: find.text('Choose image')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Confirm upload'));
    await tester.pumpAndSettle();

    expect(
      find.textContaining('Image upload failed: FormatException: Upload returned an invalid image URL'),
      findsOneWidget,
    );
    expect(tester.widget<TextField>(heroField).controller!.text, isEmpty);
    expect(repository.uploadAttempts, 1);
    expect(tester.takeException(), isNull);
  });

  for (final invalidUrl in <String>[
    'http://cdn.example.test/gallery/image.jpg',
    '/gallery/image.jpg',
    '',
    'https://',
    'https://user:password@cdn.example.test/gallery/image.jpg',
    r'https:\cdn.example.test\gallery\image.jpg',
    'https://cdn.example.test/gallery/image\u0000.jpg',
  ]) {
    testWidgets('rejects invalid gallery upload URL: "$invalidUrl"',
        (tester) async {
      final site = <String, dynamic>{
        'tenantId': 'tenant-1',
        'theme': {'primary': '#F57C00', 'secondary': '#8B2E1B', 'background': '#FFF4DE', 'surface': '#FFFDF8', 'accent': '#E65100'},
        'header': {'languages': ['हिन्दी']},
        'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
        'about': {}, 'contact': {},
        'templeDirectory': {'enabled': true, 'limit': 6},
        'events': {'enabled': true, 'items': []},
        'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
        'seva': {'enabled': true, 'items': []},
        'quickInfo': [],
      };
      final repository = RecordingWebsiteRepository(site)..uploadUrl = invalidUrl;
      await tester.pumpWidget(MaterialApp(
        home: WebsiteEditorPage(
          repository: repository,
          tenantName: 'Bade Baba Kharadi',
          imagePicker: () async => FilePickerResult([
            PlatformFile(
              name: 'gallery.jpg',
              size: 4,
              bytes: Uint8List.fromList([0xff, 0xd8, 0xff, 0xd9]),
            ),
          ]),
        ),
      ));
      await tester.pumpAndSettle();

      final listView = find.byType(ListView).first;
      final editorScrollable = find.descendant(of: listView, matching: find.byType(Scrollable)).first;
      await tester.scrollUntilVisible(find.text('मंदिर गैलरी'), 240, scrollable: editorScrollable);
      final galleryCard = find.ancestor(of: find.text('मंदिर गैलरी'), matching: find.byType(Card)).first;
      await tester.tap(find.descendant(of: galleryCard, matching: find.text('Add')));
      await tester.pumpAndSettle();
      await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'title'), 'Main temple');
      await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'Alt text'), 'Main entrance');

      await tester.tap(find.text('Upload'));
      await tester.pumpAndSettle();

      expect(find.textContaining('Upload failed: FormatException: Upload returned an invalid image URL'), findsOneWidget);
      expect(tester.widget<TextField>(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'Image URL')).controller!.text, isEmpty);
      expect(find.text('Image uploaded. Save this item, then Save & Publish Website.'), findsNothing);
      expect(find.text('Save'), findsOneWidget);
      expect(repository.uploadAttempts, 1);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets('gallery upload can be retried after an invalid URL response',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {'primary': '#F57C00', 'secondary': '#8B2E1B', 'background': '#FFF4DE', 'surface': '#FFFDF8', 'accent': '#E65100'},
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi', 'imageUrl': ''},
      'about': {}, 'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'title': 'मंदिर गैलरी', 'items': []},
      'seva': {'enabled': true, 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site)
      ..uploadUrl = 'http://cdn.example.test/invalid.jpg';
    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
        imagePicker: () async => FilePickerResult([
          PlatformFile(
            name: 'gallery.jpg',
            size: 4,
            bytes: Uint8List.fromList([0xff, 0xd8, 0xff, 0xd9]),
          ),
        ]),
      ),
    ));
    await tester.pumpAndSettle();

    final listView = find.byType(ListView).first;
    final editorScrollable = find.descendant(of: listView, matching: find.byType(Scrollable)).first;
    await tester.scrollUntilVisible(find.text('मंदिर गैलरी'), 240, scrollable: editorScrollable);
    final galleryCard = find.ancestor(of: find.text('मंदिर गैलरी'), matching: find.byType(Card)).first;
    await tester.tap(find.descendant(of: galleryCard, matching: find.text('Add')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'title'), 'Main temple');
    await tester.enterText(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'Alt text'), 'Main entrance');

    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Upload failed: FormatException: Upload returned an invalid image URL'), findsOneWidget);
    expect(tester.widget<TextField>(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'Image URL')).controller!.text, isEmpty);

    repository.uploadUrl = 'https://cdn.example.test/gallery/recovered.jpg';
    await tester.tap(find.text('Upload'));
    await tester.pumpAndSettle();

    expect(find.text('Image uploaded. Save this item, then Save & Publish Website.'), findsOneWidget);
    expect(tester.widget<TextField>(find.byWidgetPredicate((w) => w is TextField && w.decoration?.labelText == 'Image URL')).controller!.text, 'https://cdn.example.test/gallery/recovered.jpg');
    expect(repository.uploadAttempts, 2);
    expect(tester.takeException(), isNull);
  });


  testWidgets('publishes tenant-configured public team profiles through website config',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {
        'primary': '#F57C00',
        'secondary': '#8B2E1B',
        'background': '#FFF4DE',
        'surface': '#FFFDF8',
        'accent': '#E65100',
      },
      'header': {'languages': ['हिन्दी']},
      'hero': {'title': 'Bade Baba Kharadi'},
      'about': {},
      'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'items': []},
      'seva': {'enabled': true, 'items': []},
      'team': {'enabled': false, 'title': 'मंदिर की टीम', 'items': []},
      'quickInfo': [],
    };
    final repository = RecordingWebsiteRepository(site);

    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
      ),
    ));
    await tester.pumpAndSettle();

    final editorList = find.byKey(const Key('website-editor-scroll'));

    Future<void> revealEditorItem(Finder target) async {
      // ListView builds later sections lazily. Drag its viewport until the
      // target is built, then let ensureVisible use the target's actual
      // enclosing Scrollable instead of guessing among nested scrollables.
      for (var attempt = 0; attempt < 30 && target.evaluate().isEmpty; attempt++) {
        await tester.drag(editorList, const Offset(0, -240));
        await tester.pumpAndSettle();
      }
      expect(target, findsOneWidget, reason: 'Expected editor item to be built');
      await tester.ensureVisible(target);
      await tester.pumpAndSettle();
    }

    final sectionControls = find.text('Section controls');
    await revealEditorItem(sectionControls);
    await tester.tap(sectionControls);
    await tester.pumpAndSettle();

    final teamToggle = find.text('Public temple team section');
    await revealEditorItem(teamToggle);
    await tester.tap(teamToggle);
    await tester.pumpAndSettle();

    final teamHeading = find.text('Public temple team / सार्वजनिक टीम');
    await revealEditorItem(teamHeading);
    await tester.tap(teamHeading);
    await tester.pumpAndSettle();
    final teamCard = find.ancestor(of: teamHeading, matching: find.byType(Card)).first;
    final addButton = find.descendant(of: teamCard, matching: find.text('Add'));
    await revealEditorItem(addButton);
    await tester.tap(addButton);
    await tester.pumpAndSettle();

    Future<void> enterField(String label, String value) async {
      final field = find.byWidgetPredicate(
        (widget) => widget is TextField &&
            widget.decoration?.labelText == label,
      );
      expect(field, findsOneWidget, reason: 'Expected public team field: $label');
      await tester.enterText(field, value);
    }

    await enterField('Member name', 'Approved public trustee');
    await enterField('Role', 'Temple trustee');
    await enterField('Biography', 'A tenant-approved public profile.');
    await tester.tap(find.text('Save').last);
    await tester.pumpAndSettle();

    await tester.tap(find.text('Save & Publish Website'));
    await tester.pumpAndSettle();

    expect(repository.published, isNotNull);
    final team = repository.published!['team'] as Map<String, dynamic>;
    expect(team['enabled'], isTrue);
    expect(team['title'], 'मंदिर की टीम');
    final members = team['items'] as List<dynamic>;
    expect(members, hasLength(1));
    expect((members.single as Map<String, dynamic>)['id'], isNotEmpty);
    expect(members.single, containsPair('name', 'Approved public trustee'));
    expect(members.single, containsPair('role', 'Temple trustee'));
    expect(members.single, containsPair('bio', 'A tenant-approved public profile.'));
    expect(tester.takeException(), isNull);
  });
  testWidgets('publishes tenant announcement bar text through hero eyebrow',
      (tester) async {
    final site = <String, dynamic>{
      'tenantId': 'tenant-1',
      'theme': {
        'primary': '#F57C00',
        'secondary': '#8B2E1B',
        'background': '#FFF4DE',
        'surface': '#FFFDF8',
        'accent': '#E65100',
      },
      'header': {'languages': ['हिन्दी', 'मराठी']},
      'hero': {
        'eyebrow': '॥ जय जिनेन्द्र ॥',
        'title': 'Bade Baba Kharadi',
      },
      'about': {},
      'contact': {},
      'templeDirectory': {'enabled': true, 'limit': 6},
      'events': {'enabled': true, 'items': []},
      'gallery': {'enabled': true, 'items': []},
      'seva': {'enabled': true, 'items': []},
      'team': {'enabled': false, 'title': 'मंदिर की टीम', 'items': []},
      'quickInfo': [],
      'localizedContent': {
        'mr': {
          'hero': {'eyebrow': 'मराठीतील मंदिर घोषणा'},
        },
      },
    };
    final repository = RecordingWebsiteRepository(site);

    await tester.pumpWidget(MaterialApp(
      home: WebsiteEditorPage(
        repository: repository,
        tenantName: 'Bade Baba Kharadi',
      ),
    ));
    await tester.pumpAndSettle();

    final editorList = find.byKey(const Key('website-editor-scroll'));

    Future<void> revealEditorItem(Finder target) async {
      for (var attempt = 0; attempt < 30 && target.evaluate().isEmpty; attempt++) {
        await tester.drag(editorList, const Offset(0, -240));
        await tester.pumpAndSettle();
      }
      expect(target, findsOneWidget, reason: 'Expected editor item to be built');
      await tester.ensureVisible(target);
      await tester.pumpAndSettle();
    }

    final heroSection = find.text('Hero / मुख्य भाग');
    await revealEditorItem(heroSection);
    await tester.tap(heroSection);
    await tester.pumpAndSettle();

    final eyebrowField = find.byWidgetPredicate(
      (widget) => widget is TextField &&
          widget.decoration?.labelText == 'Announcement bar / शीर्ष पट्टी',
    );
    await revealEditorItem(eyebrowField);
    expect(
      tester.widget<TextField>(eyebrowField).controller!.text,
      '॥ जय जिनेन्द्र ॥',
    );
    await tester.enterText(eyebrowField, 'Temple announcement reviewed by admin');
    await tester.tap(find.text('Save & Publish Website'));
    await tester.pumpAndSettle();

    expect(repository.published, isNotNull);
    final publishedHero = repository.published!['hero'] as Map<String, dynamic>;
    expect(publishedHero['eyebrow'], 'Temple announcement reviewed by admin');
    expect(publishedHero['title'], 'Bade Baba Kharadi');
    expect(
      repository.published!['localizedContent'],
      equals(site['localizedContent']),
    );
    expect(tester.takeException(), isNull);
  });

}
